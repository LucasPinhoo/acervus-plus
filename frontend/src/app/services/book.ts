import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Book {
  id?: number;
  title: string;
  author: string;
  publisher?: string;
  synopsis?: string;
  isbn: string;
  category: number;
  category_name?: string;
  publication_year?: number | null;
  pdf_file?: string;
  created_at?: string;
}

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private apiUrl = 'http://127.0.0.1:8000/api/books/';

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  getBooks(): Observable<Book[]> {
    return this.http.get<Book[]>(this.apiUrl, { headers: this.getAuthHeaders() });
  }

  createBook(formData: FormData): Observable<Book> {
    return this.http.post<Book>(this.apiUrl, formData, { headers: this.getAuthHeaders() });
  }

  updateBook(id: number, formData: FormData): Observable<Book> {
    return this.http.patch<Book>(`${this.apiUrl}${id}/`, formData, { headers: this.getAuthHeaders() });
  }

  deleteBook(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}${id}/`, { headers: this.getAuthHeaders() });
  }

  readBook(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}${id}/read/`, {
      headers: this.getAuthHeaders(),
      responseType: 'blob'
    });
  }

  downloadBook(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}${id}/download/`, {
      headers: this.getAuthHeaders(),
      responseType: 'blob'
    });
  }
}
