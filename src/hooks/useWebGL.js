import { useEffect, useState } from 'react';
import { detectWebGLSupport } from '../components/three/webglSupport';

export function useWebGL() {
  const [info, setInfo] = useState(() => detectWebGLSupport());

  useEffect(() => {
    setInfo(detectWebGLSupport());
  }, []);

  return info;
}

export default useWebGL;
