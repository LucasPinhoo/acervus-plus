import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoriteService, Favorite } from '../../services/favorite';
import { BookService } from '../../services/book';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink],
  templateUrl: './favorites.html',
  styleUrl: './favorites.css'
})
export class Favorites implements OnInit {
  favorites: Favorite[] = [];
  message = '';
  errorMessage = '';

  constructor(
    private favoriteService: FavoriteService,
    private bookService: BookService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.carregarFavoritos();
  }

  carregarFavoritos(): void {
    this.favoriteService.getFavorites().subscribe({
      next: (data) => {
        this.favorites = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erro ao carregar favoritos.';
        this.cdr.detectChanges();
      }
    });
  }

  remover(id: number): void {
    this.message = '';
    this.errorMessage = '';
    this.favoriteService.removeFavorite(id).subscribe({
      next: () => {
        this.message = 'Livro removido dos favoritos.';
        this.carregarFavoritos();
      },
      error: () => {
        this.errorMessage = 'Erro ao remover favorito.';
        this.cdr.detectChanges();
      }
    });
  }

  baixarPdf(bookId: number, title: string): void {
    this.bookService.downloadBook(bookId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.errorMessage = 'Erro ao baixar o PDF.';
        this.cdr.detectChanges();
      }
    });
  }
}
