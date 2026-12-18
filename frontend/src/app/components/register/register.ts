import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  userData = {
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    matricula: '',
    password: ''
  };
  errorMessage = '';

  constructor(
    private authService: Auth,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  onSubmit(): void {
    this.errorMessage = '';
    this.authService.register(this.userData).subscribe({
      next: () => {
        alert('Cadastro realizado com sucesso! Faça login.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        if (err.error?.password) {
          this.errorMessage = err.error.password[0];
        } else if (err.error?.email) {
          this.errorMessage = err.error.email[0];
        } else if (err.error?.matricula) {
          this.errorMessage = err.error.matricula[0];
        } else {
          this.errorMessage = 'Erro ao cadastrar. Verifique os dados digitados.';
        }
        this.cdr.detectChanges();
      }
    });
  }
}
