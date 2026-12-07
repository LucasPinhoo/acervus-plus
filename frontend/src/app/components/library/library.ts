import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookService, Book } from '../../services/book';
import { CategoryService, Category } from '../../services/category';

@Component({
  selector: 'app-library',
  imports: [FormsModule, RouterLink],
  templateUrl: './library.html',
  styleUrl: './library.css'
})
export class Library implements OnInit {
  books: Book[] = [];
  categories: Category[] = [];
  authors: string[] = [];
  years: number[] = [];

  searchTerm = '';
  selectedAuthor = '';
  selectedCategory = '';
  selectedYear = '';

  errorMessage = '';

  constructor(
    private bookService: BookService,
    private categoryService: CategoryService,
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
}
