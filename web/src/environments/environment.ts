/** Used by `ng build` (production → GitHub Pages). */
export const environment = {
  production: true,
  /** App Service "Default domain", with https:// and no slash at the end. */
  apiUrl: 'https://derikportfolio-ehemd6fjghaecpf0.southafricanorth-01.azurewebsites.net',
  /** Replace YOURSTORAGE with your storage account name. */
  snapshotUrl: 'https://stdtportfolio01.blob.core.windows.net/public/snapshot/portfolio.json',
  /** Secret login route: https://derikthabede-dev.github.io/Portfolio/#/<adminPath> */
  adminPath: 'owner-console'
};