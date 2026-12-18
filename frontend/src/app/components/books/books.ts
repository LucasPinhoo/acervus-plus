import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookService, Book } from '../../services/book';
import { CategoryService, Category } from '../../services/category';

@Component({
  selector: 'app-books',
  imports: [FormsModule, RouterLink],
  templateUrl: './books.html',
  styleUrl: './books.css'
})
export class Books implements OnInit {
  books: Book[] = [];
  categories: Category[] = [];

  title = '';
  author = '';
  publisher = '';
  synopsis = '';
  isbn = '';
  categoryId: number | null = null;
  publicationYear: number | null = null;
  selectedFile: File | null = null;

  isEditing = false;
  editingId: number | null = null;

  message = '';
  errorMessage = '';

  constructor(
    private bookService: BookService,
    private categoryService: CategoryService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.carregarLivros();
    this.carregarCategorias();
  }

  carregarLivros(): void {
    this.bookService.getBooks().subscribe({
      next: (data) => {
        this.books = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erro ao carregar livros.';
        this.cdr.detectChanges();
      }
    });
  }

  carregarCategorias(): void {
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.cdr.detectChanges();
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
    }
  }

  iniciarEdicao(book: Book): void {
    this.isEditing = true;
    this.editingId = book.id ?? null;
    this.title = book.title;
    this.author = book.author;
    this.publisher = book.publisher || '';
    this.synopsis = book.synopsis || '';
    this.isbn = book.isbn;
    this.categoryId = book.category;
    this.publicationYear = book.publication_year ?? null;
    this.selectedFile = null;
    this.message = '';
    this.errorMessage = '';
  }

  cancelarEdicao(fileInput?: HTMLInputElement): void {
    this.isEditing = false;
    this.editingId = null;
    this.title = '';
    this.author = '';
    this.publisher = '';
    this.synopsis = '';
    this.isbn = '';
    this.categoryId = null;
    this.publicationYear = null;
    this.selectedFile = null;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  salvar(fileInput: HTMLInputElement): void {
    this.message = '';
    this.errorMessage = '';

    if (!this.title.trim() || !this.author.trim() || !this.isbn.trim() || !this.categoryId) {
      this.errorMessage = 'Preencha título, autor, ISBN e categoria.';
      return;
    }

    if (!this.isEditing && !this.selectedFile) {
      this.errorMessage = 'Selecione um arquivo PDF.';
      return;
    }

    if (this.selectedFile) {
      if (!this.selectedFile.name.toLowerCase().endsWith('.pdf')) {
        this.errorMessage = 'O arquivo deve ser um PDF.';
        return;
      }

      const maxSize = 50 * 1024 * 1024;
      if (this.selectedFile.size > maxSize) {
        this.errorMessage = 'O arquivo PDF não pode ultrapassar 50 MB.';
        return;
      }
    }

    const formData = new FormData();
    formData.append('title', this.title);
    formData.append('author', this.author);
    formData.append('publisher', this.publisher);
    formData.append('synopsis', this.synopsis);
    formData.append('isbn', this.isbn);
    formData.append('category', String(this.categoryId));
    if (this.publicationYear) {
      formData.append('publication_year', String(this.publicationYear));
    }
    if (this.selectedFile) {
      formData.append('pdf_file', this.selectedFile);
    }

    if (this.isEditing && this.editingId) {
      this.bookService.updateBook(this.editingId, formData).subscribe({
        next: () => {
          this.message = 'Livro atualizado com sucesso!';
          this.cancelarEdicao(fileInput);
          this.carregarLivros();
        },
        error: (err) => this.tratarErro(err)
      });
    } else {
      this.bookService.createBook(formData).subscribe({
        next: () => {
          this.message = 'Livro cadastrado com sucesso!';
          this.cancelarEdicao(fileInput);
          this.carregarLivros();
        },
        error: (err) => this.tratarErro(err)
      });
    }
  }

  private tratarErro(err: any): void {
    if (err.status === 403) {
      this.errorMessage = 'Apenas professores e administradores podem alterar livros.';
    } else if (err.error?.isbn) {
      this.errorMessage = err.error.isbn[0];
    } else if (err.error?.pdf_file) {
      this.errorMessage = err.error.pdf_file[0];
    } else if (err.error?.non_field_errors) {
      this.errorMessage = err.error.non_field_errors[0];
    } else {
      this.errorMessage = 'Erro ao salvar livro. Verifique os dados.';
    }
    this.cdr.detectChanges();
  }

  deletar(id: number | undefined): void {
    if (!id) return;
    if (confirm('Deseja realmente excluir este livro?')) {
      this.bookService.deleteBook(id).subscribe({
        next: () => {
          this.message = 'Livro excluído com sucesso!';
          this.carregarLivros();
        },
        error: (err) => {
          this.errorMessage = err.status === 403
            ? 'Apenas professores e administradores podem excluir livros.'
            : 'Erro ao excluir livro.';
          this.cdr.detectChanges();
        }
      });
    }
  }
}
