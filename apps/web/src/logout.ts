import { api } from './api';

export async function logout() {
  if (!confirm('Se déconnecter de Vinono sur cet appareil ?')) return;
  await api.logout().catch(() => undefined);
  window.location.assign('/');
}
