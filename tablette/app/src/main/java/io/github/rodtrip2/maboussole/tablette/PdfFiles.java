package io.github.rodtrip2.maboussole.tablette;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/** PDF créés avec l'accord d'un soignant : rangés dans Téléchargements › Ma boussole, à récupérer puis effacer. */
final class PdfFiles {
    private static final String FOLDER = Environment.DIRECTORY_DOWNLOADS + "/Ma boussole";
    private final Context context;

    PdfFiles(Context context) {
        this.context = context;
    }

    void save(String name, byte[] data) throws IOException {
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (Build.VERSION.SDK_INT < 29) {
            try (OutputStream out = new FileOutputStream(new File(oldFolder(), System.currentTimeMillis() + "_" + safe))) {
                out.write(data);
            }
            return;
        }
        ContentResolver resolver = context.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
        v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, FOLDER);
        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new IOException("Enregistrement refusé");
        try (OutputStream out = resolver.openOutputStream(uri)) {
            if (out == null) throw new IOException("Enregistrement refusé");
            out.write(data);
        }
    }

    int count() {
        if (Build.VERSION.SDK_INT < 29) return oldFiles().length;
        return ours().size();
    }

    void deleteAll() {
        if (Build.VERSION.SDK_INT < 29) {
            for (File f : oldFiles()) f.delete();
            return;
        }
        for (Uri uri : ours()) context.getContentResolver().delete(uri, null, null);
    }

    /** Seuls les fichiers créés par cette application sont visibles ici : les autres ne risquent rien. */
    private List<Uri> ours() {
        List<Uri> list = new ArrayList<>();
        try (Cursor c = context.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                new String[] {MediaStore.MediaColumns._ID}, MediaStore.MediaColumns.OWNER_PACKAGE_NAME + "=?",
                new String[] {context.getPackageName()}, null)) {
            while (c != null && c.moveToNext()) {
                list.add(ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0)));
            }
        }
        return list;
    }

    private File oldFolder() {
        return context.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
    }

    private File[] oldFiles() {
        File[] files = oldFolder().listFiles();
        return files == null ? new File[0] : files;
    }
}
