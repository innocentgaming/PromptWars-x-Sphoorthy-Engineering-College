/**
 * Provision an isolated ephemeral demo session using the real registration API
 * so visitors and hackathon judges can test the live 5-layer model without
 * filling out a login/registration form or hardcoding credentials.
 */
export async function startEphemeralDemoSession(
  registerFn: (email: string, fullName: string, password: string) => Promise<void>
): Promise<void> {
  const randBytes = new Uint8Array(12);
  window.crypto.getRandomValues(randBytes);
  const suffix = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const demoEmail = `demo_${Date.now()}_${suffix.slice(0, 6)}@example.com`;
  const demoPassword = `Demo!${suffix}`;
  await registerFn(demoEmail, 'Demo Visitor', demoPassword);
}
