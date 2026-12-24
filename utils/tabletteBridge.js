/**
 * Enregistrer un PDF ou imprimer. Dans l'application pour tablette, le navigateur intégré ne sait faire ni
 * l'un ni l'autre : on passe par l'application (window.MaBoussole), qui refuse si un soignant ne l'a pas permis.
 */
const app = () => (typeof window === 'undefined' ? undefined : window.MaBoussole)

export function savePdf(doc, name) {
  if (app()) app().pdf(name, doc.output('datauristring').split(',').pop())
  else doc.save(name)
}

export function printPageOrTablet() {
  if (app()) app().print()
  else window.print()
}
