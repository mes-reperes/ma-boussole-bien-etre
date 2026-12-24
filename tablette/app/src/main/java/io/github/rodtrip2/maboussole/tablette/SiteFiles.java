package io.github.rodtrip2.maboussole.tablette;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Répond aux demandes de la page avec les fichiers du site inclus dans l'application (assets/www).
 * Toute autre adresse est refusée : rien ne vient d'Internet, rien n'y part.
 */
final class SiteFiles {
    /** Adresse réservée par Google aux fichiers internes des applications : elle n'existe pas sur Internet. */
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/";

    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[][] t = {
            {"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"json", "application/json"},
            {"svg", "image/svg+xml"}, {"png", "image/png"}, {"ico", "image/x-icon"}, {"woff2", "font/woff2"},
            {"mp3", "audio/mpeg"}, {"webmanifest", "application/manifest+json"}, {"txt", "text/plain"},
        };
        for (String[] x : t) TYPES.put(x[0], x[1]);
    }

    private final AssetManager assets;
    /** Contenu de /tablette-options.js : options activées par le soignant. */
    volatile String options = "";

    SiteFiles(AssetManager assets) {
        this.assets = assets;
    }

    static boolean isSite(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost());
    }

    WebResourceResponse respond(WebResourceRequest request) {
        Uri uri = request.getUrl();
        String path = uri.getPath();
        if (!isSite(uri) || path == null || path.contains("..")) return empty(403, "Forbidden");
        if (path.equals("/tablette-options.js")) {
            Map<String, String> noStore = new HashMap<>();
            noStore.put("Cache-Control", "no-store");
            return new WebResourceResponse("text/javascript", "utf-8", 200, "OK", noStore,
                    new ByteArrayInputStream(options.getBytes(StandardCharsets.UTF_8)));
        }
        if (path.endsWith("/")) path += "index.html";
        else if (path.lastIndexOf('.') < path.lastIndexOf('/')) path += "/index.html";
        String file = "www" + path;
        String ext = file.substring(file.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String type = TYPES.getOrDefault(ext, "application/octet-stream");
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        try {
            if (ext.equals("mp3")) return audio(file, type, headers, request.getRequestHeaders());
            boolean text = type.startsWith("text/") || ext.equals("json") || ext.equals("svg");
            return new WebResourceResponse(type, text ? "utf-8" : null, 200, "OK", headers, assets.open(file));
        } catch (IOException e) {
            return empty(404, "Not Found");
        }
    }

    /** Sons : réponses partielles, nécessaires pour avancer, reculer et relire en boucle. */
    private WebResourceResponse audio(String file, String type, Map<String, String> headers, Map<String, String> asked)
            throws IOException {
        long total;
        try (AssetFileDescriptor fd = assets.openFd(file)) {
            total = fd.getLength();
        }
        headers.put("Accept-Ranges", "bytes");
        String range = null;
        for (Map.Entry<String, String> h : asked.entrySet()) {
            if (h.getKey().equalsIgnoreCase("Range")) range = h.getValue();
        }
        long[] r = parseRange(range, total);
        InputStream in = assets.open(file);
        if (r == null) {
            headers.put("Content-Length", String.valueOf(total));
            return new WebResourceResponse(type, null, 200, "OK", headers, in);
        }
        for (long left = r[0]; left > 0; ) {
            long n = in.skip(left);
            if (n <= 0) break;
            left -= n;
        }
        headers.put("Content-Range", "bytes " + r[0] + "-" + r[1] + "/" + total);
        headers.put("Content-Length", String.valueOf(r[1] - r[0] + 1));
        return new WebResourceResponse(type, null, 206, "Partial Content", headers, new Limited(in, r[1] - r[0] + 1));
    }

    /** « bytes=début-fin » → {début, fin}, ou null s'il faut tout envoyer. */
    static long[] parseRange(String range, long total) {
        if (range == null || !range.matches("bytes=\\d+-\\d*")) return null;
        String[] p = range.substring(6).split("-", 2);
        try {
            long start = Long.parseLong(p[0]);
            long end = p[1].isEmpty() ? total - 1 : Math.min(Long.parseLong(p[1]), total - 1);
            return start > end ? null : new long[] {start, end};
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static WebResourceResponse empty(int code, String reason) {
        return new WebResourceResponse("text/plain", "utf-8", code, reason, new HashMap<>(),
                new ByteArrayInputStream(new byte[0]));
    }

    private static final class Limited extends FilterInputStream {
        private long left;

        Limited(InputStream in, long left) {
            super(in);
            this.left = left;
        }

        @Override
        public int read() throws IOException {
            if (left <= 0) return -1;
            int b = super.read();
            if (b >= 0) left--;
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            if (left <= 0) return -1;
            int n = super.read(b, off, (int) Math.min(len, left));
            if (n > 0) left -= n;
            return n;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(super.available(), left);
        }
    }
}
