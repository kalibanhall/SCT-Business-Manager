import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Invoice, Client, Settings } from '../types';
import logoDataUrl from '../assets/images/logo-base64.txt?raw';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

// Fonction de formatage des nombres avec espaces normaux (évite les caractères spéciaux)
const formatNumber = (value: number, decimals: number = 2): string => {
  const parts = value.toFixed(decimals).split('.');
  // Ajouter des espaces comme séparateurs de milliers (espace normal, pas insécable)
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decimals > 0 ? parts.join(',') : parts[0];
};

// Couleurs du thème Source Creative (exactes comme dans le PDF original)
const COLORS = {
  orange: { r: 255, g: 194, b: 8 },       // 1.0, 0.76, 0.03 - Header orange
  green: { r: 41, g: 166, b: 69 },         // 0.16, 0.65, 0.27 - Footer vert
  blue: { r: 61, g: 120, b: 200 },         // 0.24, 0.47, 0.78 - Tableau bleu
  gray: { r: 100, g: 100, b: 100 },        // 0.392 - Texte gris
  grayNote: { r: 80, g: 80, b: 80 },       // 0.314 - Notes description
  black: { r: 0, g: 0, b: 0 },
  white: { r: 255, g: 255, b: 255 },
  lightGray: { r: 247, g: 250, b: 250 },   // 0.97, 0.98, 0.98 - Fond lignes tableau
};

export async function generateInvoicePDF(invoice: Invoice, client: Client, settings: Settings) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',  // Utiliser les points comme l'original
    format: 'a4'
  });
  
  const pageWidth = 595.28;  // A4 en points
  const pageHeight = 841.89; // A4 en points

  // ========== HEADER - Barre orange en haut (8mm = 22.68pt) ==========
  doc.setFillColor(COLORS.orange.r, COLORS.orange.g, COLORS.orange.b);
  doc.rect(0, 0, pageWidth, 22.68, 'F');

  // ========== FOOTER - Barre verte en bas (8mm = 22.68pt) ==========
  // Position: commence à Y = 5.67pt depuis le bas, hauteur 22.68pt
  doc.setFillColor(COLORS.green.r, COLORS.green.g, COLORS.green.b);
  doc.rect(0, pageHeight - 22.68, pageWidth, 22.68, 'F');
  
  // Website DANS le footer vert (Y = 14pt depuis le bas = pageHeight - 14)
  doc.setTextColor(COLORS.gray.r, COLORS.gray.g, COLORS.gray.b);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.company.website, pageWidth / 2, pageHeight - 8, { align: 'center' });

  // ========== LOGO ==========
  try {
    const logoData = logoDataUrl.trim();
    // Position exacte: x=42.52pt (15mm), y depuis le haut = 841.89 - 714.33 - 85 = 42.56pt
    // Taille: 170x85 pt
    doc.addImage(logoData, 'PNG', 42.52, 42, 170, 85);
  } catch (e) {
    console.warn('Erreur chargement logo:', e);
    drawTextLogo(doc, 42.52, 90);
  }

  // ========== INFOS ENTREPRISE (à droite) ==========
  const companyX = 340.16;  // Position exacte du PDF original
  let companyY = 62;        // Commence en haut
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  doc.text(settings.company.name, companyX, companyY);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  companyY += 12;
  doc.text(settings.company.address, companyX, companyY);
  companyY += 10;
  doc.text(settings.company.city, companyX, companyY);
  companyY += 10;
  doc.text(`Tél: ${settings.company.phone}`, companyX, companyY);
  companyY += 10;
  doc.text(`Email: ${settings.company.email}`, companyX, companyY);
  companyY += 10;
  doc.text(`RCCM: ${settings.company.rccm}`, companyX, companyY);
  companyY += 10;
  doc.text(`ID National: ${settings.company.idNational}`, companyX, companyY);

  // ========== TITRE DE LA FACTURE ==========
  const isProforma = invoice.type === 'proforma';
  const invoiceTitle = isProforma ? 'FACTURE PROFORMA' : 'FACTURE';
  
  // Titre centré sous le logo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  doc.text(invoiceTitle, pageWidth / 2, 170, { align: 'center' });
  
  // Ligne décorative sous le titre
  doc.setDrawColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  doc.setLineWidth(2);
  const titleWidth = doc.getTextWidth(invoiceTitle);
  doc.line((pageWidth - titleWidth) / 2 - 10, 176, (pageWidth + titleWidth) / 2 + 10, 176);

  // ========== WATERMARK PROFORMA ==========
  if (isProforma) {
    doc.saveGraphicsState();
    doc.setGState(new (doc as any).GState({ opacity: 0.06 }));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(80);
    doc.setTextColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
    // Rotation du texte en diagonale
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;
    doc.text('PROFORMA', centerX, centerY, { 
      align: 'center',
      angle: 45
    });
    doc.restoreGraphicsState();
  }

  // ========== INFOS CLIENT (à gauche) ==========
  // Position Y exacte: 841.89 - 530.08 = 311.81 depuis le haut
  const clientX = 56.69;
  let clientY = 312;
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  doc.text('Facturé à:', clientX, clientY);
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  clientY += 17;
  doc.text(client.name, clientX, clientY);
  
  doc.setFont('helvetica', 'normal');
  clientY += 14;
  doc.text(client.address, clientX, clientY);
  clientY += 11;
  doc.text(client.city, clientX, clientY);
  clientY += 11;
  doc.text(`Tél: ${client.phone}`, clientX, clientY);
  clientY += 11;
  doc.text(`Email: ${client.email}`, clientX, clientY);

  // ========== NUMÉRO ET DATE (à droite) ==========
  const infoX = 425.20;
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  // N° facture avec préfixe approprié
  const numberLabel = isProforma ? `N° ${invoice.number}` : `N° ${invoice.number}`;
  doc.text(numberLabel, infoX, 283);
  // Date
  doc.text(`Date: ${formatDate(invoice.createdAt)}`, infoX, 320);
  
  // Émis par (en gris)
  doc.setFontSize(8);
  doc.setTextColor(COLORS.gray.r, COLORS.gray.g, COLORS.gray.b);
  doc.text(`Émis par: ${invoice.createdByName}`, infoX, 349);
  
  // Indication proforma (validité)
  if (isProforma) {
    doc.setFontSize(7);
    doc.setTextColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
    doc.text('Ce document est une facture proforma', infoX, 362);
    doc.text('et ne constitue pas une facture définitive.', infoX, 372);
  }

  // ========== TABLEAU DES ARTICLES ==========
  // Position du tableau remontée
  const tableY = 400;
  const tableX = 56.69;
  const tableEndX = 581.10;
  const tableWidth = tableEndX - tableX; // 524.41
  
  // Hauteurs
  const headerHeight = 51.02;  // Hauteur du header bleu
  
  // Positions X des colonnes (lignes verticales)
  const col2X = 311.81;  // Fin Description / Début Qté
  const col3X = 368.50;  // Fin Qté / Début Prix Unit
  const col4X = 467.72;  // Fin Prix Unit / Début Total

  // ========== HEADER DU TABLEAU - Un seul rectangle bleu ==========
  doc.setFillColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  doc.rect(tableX, tableY, tableWidth, headerHeight, 'F');
  
  // Texte du header (blanc, gras)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(COLORS.white.r, COLORS.white.g, COLORS.white.b);
  
  const headerTextY = tableY + 32;  // Centré verticalement dans le header
  doc.text('Description', tableX + 6, headerTextY);
  doc.text('Qté', col2X + 22, headerTextY);
  doc.text('Prix Unit.', col3X + 31, headerTextY);
  doc.text('Total', col4X + 47, headerTextY);

  // ========== LIGNES DE DONNÉES ==========
  let currentY = tableY + headerHeight;
  
  invoice.items.forEach((item) => {
    // Largeur maximale pour la description (colonne Description - padding)
    const descriptionMaxWidth = col2X - tableX - 12;
    
    // Calculer la hauteur nécessaire pour cette ligne
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const productNameLines = doc.splitTextToSize(item.productName, descriptionMaxWidth);
    
    let descriptionLines: string[] = [];
    if (item.description) {
      doc.setFontSize(7);
      descriptionLines = doc.splitTextToSize(item.description, descriptionMaxWidth);
    }
    
    // Calculer la hauteur dynamique de la ligne
    const productNameHeight = productNameLines.length * 10;
    const descriptionHeight = descriptionLines.length * 9;
    const minRowHeight = 51.02;
    const calculatedHeight = Math.max(minRowHeight, productNameHeight + descriptionHeight + 20);
    
    // Fond gris clair pour la cellule Description seulement (comme l'original)
    doc.setFillColor(COLORS.lightGray.r, COLORS.lightGray.g, COLORS.lightGray.b);
    doc.rect(tableX, currentY, col2X - tableX, calculatedHeight, 'F');
    
    // Texte de la description (produit) - noir
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
    doc.text(productNameLines, tableX + 6, currentY + 15);
    
    // Note/description additionnelle (gris, plus petit)
    if (item.description && descriptionLines.length > 0) {
      doc.setFontSize(7);
      doc.setTextColor(COLORS.grayNote.r, COLORS.grayNote.g, COLORS.grayNote.b);
      const descriptionY = currentY + 15 + productNameHeight + 5;
      doc.text(descriptionLines, tableX + 6, descriptionY);
    }
    
    // Quantité (centrée dans sa colonne)
    doc.setFontSize(8);
    doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
    doc.text(item.quantity.toString(), col2X + 26, currentY + 20);
    
    // Prix unitaire (format français)
    doc.text(`${formatNumber(item.unitPrice, 2)} ${invoice.currency}`, col3X + 4, currentY + 20);
    // Total (format français)
    doc.text(`${formatNumber(item.total, 2)} ${invoice.currency}`, col4X + 4, currentY + 20);
    
    currentY += calculatedHeight;
  });

  // ========== BORDURES DU TABLEAU ==========
  const tableEndY = currentY;
  const totalTableHeight = tableEndY - tableY;
  
  doc.setDrawColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  doc.setLineWidth(1.42);  // 0.5mm en points
  
  // Bordure extérieure
  doc.rect(tableX, tableY, tableWidth, totalTableHeight, 'S');
  
  // Lignes verticales de séparation
  doc.line(col2X, tableY, col2X, tableEndY);
  doc.line(col3X, tableY, col3X, tableEndY);
  doc.line(col4X, tableY, col4X, tableEndY);
  
  // Ligne horizontale séparant header et données
  doc.line(tableX, tableY + headerHeight, tableEndX, tableY + headerHeight);

  // ========== TOTAUX ==========
  const totalsX = 396.85;
  const totalsValueX = pageWidth - 56.69;
  let totalsY = tableEndY + 50;
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  
  // Sous-total
  doc.text('Sous-total:', totalsX, totalsY);
  doc.text(`${formatNumber(invoice.subtotal, 2)} ${invoice.currency}`, totalsValueX, totalsY, { align: 'right' });
  
  // TVA - utiliser le taux stocké dans la facture
  const taxRate = invoice.taxRate || 0;
  totalsY += 23;
  doc.text(`TVA (${taxRate}%):`, totalsX, totalsY);
  doc.text(`${formatNumber(invoice.tax, 2)} ${invoice.currency}`, totalsValueX, totalsY, { align: 'right' });
  
  // Ligne de séparation
  totalsY += 14;
  doc.setDrawColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  doc.setLineWidth(1.42);
  doc.line(totalsX, totalsY, totalsValueX, totalsY);
  
  // Total (gras)
  totalsY += 23;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('TOTAL:', totalsX, totalsY);
  doc.text(`${formatNumber(invoice.total, 2)} ${invoice.currency}`, totalsValueX, totalsY, { align: 'right' });

  // ========== MESSAGE DE REMERCIEMENT ==========
  const thankY = totalsY + 50;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  
  if (isProforma) {
    doc.text('Ce document est une facture proforma et ne vaut pas facture définitive.', pageWidth / 2, thankY, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(COLORS.gray.r, COLORS.gray.g, COLORS.gray.b);
    doc.text('La facture définitive sera émise après confirmation de la commande.', pageWidth / 2, thankY + 14, { align: 'center' });
  } else {
    doc.text('Merci pour votre confiance !', pageWidth / 2, thankY, { align: 'center' });
  }

  // ========== COMPTES BANCAIRES ==========
  let bankY = thankY + 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(COLORS.black.r, COLORS.black.g, COLORS.black.b);
  doc.text('Comptes / Payable à :', pageWidth / 2, bankY, { align: 'center' });
  
  bankY += 17;
  
  settings.company.bankAccounts.forEach((account) => {
    // Numéro de compte en gras
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(`${account.accountNumber} (${account.currency})`, pageWidth / 2, bankY, { align: 'center' });
    
    // Nom du compte (normal)
    doc.setFont('helvetica', 'normal');
    bankY += 10;
    doc.text(account.accountName, pageWidth / 2, bankY, { align: 'center' });
    
    // Nom de la banque
    bankY += 10;
    doc.text(account.bankName, pageWidth / 2, bankY, { align: 'center' });
    
    bankY += 17;
  });

  // ========== TÉLÉCHARGER ==========
  const filePrefix = isProforma ? 'Proforma' : 'Facture';
  doc.save(`${filePrefix}_${invoice.number}.pdf`);
}

// Fonction pour dessiner le logo en texte (fallback si image non disponible)
function drawTextLogo(doc: jsPDF, x: number, y: number) {
  // SOURCE en orange
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(COLORS.orange.r, COLORS.orange.g, COLORS.orange.b);
  doc.text('SOURCE', x, y);
  
  // CREATIVE en bleu
  doc.setTextColor(COLORS.blue.r, COLORS.blue.g, COLORS.blue.b);
  doc.text('CREATIVE', x + 90, y);
}

// Fonction pour formater la date au format français (JJ/MM/AAAA)
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}
