import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { BookService, Book } from '../../services/book';
import { CategoryService, Category } from '../../services/category';
import { FavoriteService, Favorite } from '../../services/favorite';

@Component({
  selector: 'app-library',
  imports: [FormsModule, RouterLink],
  templateUrl: './library.html',
  styleUrl: './library.css'
})
export class Library implements OnInit {
  books: Book[] = [];
  categories: Category[] = [];
  favorites: Favorite[] = [];
  authors: string[] = [];
  years: number[] = [];

  searchTerm = '';
  selectedAuthor = '';
  selectedCategory = '';
  selectedYear = '';

  errorMessage = '';
  pdfViewerUrl: SafeResourceUrl | null = null;
  rawPdfUrl: string | null = null;
  readingBookTitle = '';

  constructor(
    private bookService: BookService,
    private categoryService: CategoryService,
    private favoriteService: FavoriteService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.bookService.getBooks().subscribe({
      next: (data) => {
        this.books = data;
        this.authors = [...new Set(data.map(b => b.author))].sort();
        this.years = [...new Set(
          data
            .map(b => b.publication_year)
            .filter((y): y is number => y !== null && y !== undefined)
        )].sort((a, b) => b - a);
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erro ao carregar o acervo.';
        this.cdr.detectChanges();
      }
    });

    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.cdr.detectChanges();
      }
    });

    this.carregarFavoritos();
  }

  carregarFavoritos(): void {
    this.favoriteService.getFavorites().subscribe({
      next: (data) => {
        this.favorites = data;
        this.cdr.detectChanges();
      }
    });
  }

  getFavoriteId(bookId: number | undefined): number | null {
    if (!bookId) return null;
    const found = this.favorites.find(f => f.book === bookId);
    return found ? found.id : null;
  }

  alternarFavorito(book: Book): void {
    if (!book.id) return;
    const favId = this.getFavoriteId(book.id);

    if (favId) {
      this.favoriteService.removeFavorite(favId).subscribe({
        next: () => this.carregarFavoritos()
      });
    } else {
      this.favoriteService.addFavorite(book.id).subscribe({
        next: () => this.carregarFavoritos()
      });
    }
  }

  get filteredBooks(): Book[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.books.filter(book => {
      const matchesSearch = !term ||
        book.title.toLowerCase().includes(term) ||
        book.author.toLowerCase().includes(term) ||
        book.isbn.toLowerCase().includes(term);

      const matchesAuthor = !this.selectedAuthor || book.author === this.selectedAuthor;
      const matchesCategory = !this.selectedCategory || String(book.category) === this.selectedCategory;
      const matchesYear = !this.selectedYear || String(book.publication_year) === this.selectedYear;

      return matchesSearch && matchesAuthor && matchesCategory && matchesYear;
    });
  }

  limparFiltros(): void {
    this.searchTerm = '';
    this.selectedAuthor = '';
    this.selectedCategory = '';
    this.selectedYear = '';
  }

  lerOnline(book: Book): void {
    if (!book.id) return;
    this.fecharLeitor();
    this.bookService.readBook(book.id).subscribe({
      next: (blob) => {
        this.rawPdfUrl = URL.createObjectURL(blob);
        this.pdfViewerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.rawPdfUrl);
        this.readingBookTitle = book.title;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erro ao abrir o PDF.';
        this.cdr.detectChanges();
      }
    });
  }

  fecharLeitor(): void {
    if (this.rawPdfUrl) {
      URL.revokeObjectURL(this.rawPdfUrl);
      this.rawPdfUrl = null;
    }
    this.pdfViewerUrl = null;
    this.readingBookTitle = '';
  }

  baixarPdf(book: Book): void {
    if (!book.id) return;
    this.bookService.downloadBook(book.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${book.title}.pdf`;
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
