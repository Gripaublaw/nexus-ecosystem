export interface GalleryImage {
  url: string;
  titol: string | null;
}

export interface ItineraryItem {
  id: number;
  nom: string;
  text: string;
  imageUrl: string | null;
  categoria: string;
  codiPublic: string | null;
}
