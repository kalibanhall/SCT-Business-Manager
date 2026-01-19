// Logo Source Creative - Utilisation du logo en base64
import logoBase64 from './images/logo-base64.txt?raw';

// Logo Source Creative - Version couleur standard (base64)
export const LogoSVG = ({ className = "w-40 h-auto" }: { className?: string }) => (
  <img 
    src={logoBase64.trim()} 
    alt="Source Creative" 
    className={className}
  />
);

// Version pour fond sombre (même logo, fond transparent)
export const LogoWhiteSVG = ({ className = "w-40 h-auto" }: { className?: string }) => (
  <img 
    src={logoBase64.trim()} 
    alt="Source Creative" 
    className={className}
  />
);

// Logo pour PDF - retourne le data URL base64
export const getLogoPDFData = () => {
  return logoBase64.trim();
};

export default LogoSVG;
