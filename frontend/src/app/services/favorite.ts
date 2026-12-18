import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Favorite {
  id: number;
  book: number;
  book_title: string;
  book_author: string;
  book_isbn: string;
  book_category: string;
  book_year?: number | null;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  private apiUrl = 'http://127.0.0.1:8000/api/favorites/';

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  getFavorites(): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(this.apiUrl, { headers: this.getAuthHeaders() });
  }

  addFavorite(bookId: number): Observable<Favorite> {
    return this.http.post<Favorite>(this.apiUrl, { book: bookId }, { headers: this.getAuthHeaders() });
  }

  removeFavorite(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}${id}/`, { headers: this.getAuthHeaders() });
  }
}
