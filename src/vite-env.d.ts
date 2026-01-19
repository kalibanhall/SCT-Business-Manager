// Déclaration pour permettre l'import de fichiers .txt comme raw string
declare module '*.txt?raw' {
  const content: string;
  export default content;
}
