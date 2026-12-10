export interface BirthdayContent {
  name: string;
  sender: string;
  specialDate: string;
  letterDate: string;
  greeting: string;
  letter: string[];
  flowers: Array<{ name: string; message: string; color: string }>;
  photos: Array<{ image: string; caption: string }>;
  songs: Array<{ title: string; artist: string; src: string }>;
  closing: string;
}

export interface SavedNote {
  id: string;
  text: string;
  createdAt: string;
}
