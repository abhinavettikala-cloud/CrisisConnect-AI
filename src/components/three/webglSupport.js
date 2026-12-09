let cachedSupport = null;

/**
 * Probes WebGL / WebGL2 support and detects software renderers (SwiftShader, llvmpipe, etc.)
 * and low-power devices without leaking WebGL contexts.
 */
export function detectWebGLSupport() {
  if (cachedSupport) return cachedSupport;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      supported: false,
      isSoftwareGl: true,
      isLowPower: true,
      recommendedQuality: 'off',
      rendererName: 'Unavailable',
    };
  }

  let supported = false;
  let isSoftwareGl = false;
  let rendererName = 'Unknown';

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');

    if (gl) {
      supported = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      rendererName = String(gl.getParameter(param) || 'WebGL');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(
        rendererName
      );
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    supported = false;
  }

  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  const deviceMemory = typeof navigator !== 'undefined' && 'deviceMemory' in navigator ? navigator.deviceMemory : 8;
  const isLowPower = cores <= 2 || deviceMemory <= 2;

  const recommendedQuality = !supported ? 'off' : isLowPower || isSoftwareGl ? 'low' : 'high';

  cachedSupport = {
    supported,
    isSoftwareGl,
    isLowPower,
    recommendedQuality,
    rendererName,
  };
  return cachedSupport;
}

export default detectWebGLSupport;
