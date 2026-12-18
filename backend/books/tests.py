from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Category, Book

class BooksAndFavoritesTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='prof1', password='Password123!')
        self.user.profile.role = 'professor'
        self.user.profile.save()
        self.client.force_authenticate(user=self.user)
        self.category = Category.objects.create(name='Tecnologia', description='Livros de TI')

    def test_create_and_list_category(self):
        res = self.client.post('/api/categories/', {'name': 'Ficção', 'description': 'Ficção científica'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        list_res = self.client.get('/api/categories/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 2)

    def test_book_isbn_validation_and_upload(self):
        pdf = SimpleUploadedFile('livro.pdf', b'%PDF-1.4 content', content_type='application/pdf')
        res = self.client.post('/api/books/', {
            'title': 'Clean Code',
            'author': 'Robert Martin',
            'isbn': '9780132350884',
            'category': self.category.id,
            'publication_year': 2008,
            'pdf_file': pdf
        }, format='multipart')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        pdf_dup = SimpleUploadedFile('livro2.pdf', b'%PDF-1.4 content', content_type='application/pdf')
        dup_res = self.client.post('/api/books/', {
            'title': 'Outro',
            'author': 'Autor',
            'isbn': '978-0-13-235088-4',
            'category': self.category.id,
            'pdf_file': pdf_dup
        }, format='multipart')
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_book_rejects_non_pdf(self):
        txt = SimpleUploadedFile('livro.txt', b'texto simples', content_type='text/plain')
        res = self.client.post('/api/books/', {
            'title': 'Invalido',
            'author': 'Autor',
            'isbn': '9780132350884',
            'category': self.category.id,
            'pdf_file': txt
        }, format='multipart')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_favorites_flow(self):
        pdf = SimpleUploadedFile('fav.pdf', b'%PDF-1.4 content', content_type='application/pdf')
        book = Book.objects.create(
            title='Livro Fav',
            author='Autor',
            isbn='9788535902775',
            category=self.category,
            pdf_file=pdf,
            uploaded_by=self.user
        )

        add_res = self.client.post('/api/favorites/', {'book': book.id}, format='json')
        self.assertEqual(add_res.status_code, status.HTTP_201_CREATED)

        dup_res = self.client.post('/api/favorites/', {'book': book.id}, format='json')
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        fav_id = add_res.data['id']
        del_res = self.client.delete(f'/api/favorites/{fav_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_aluno_cannot_upload_book(self):
        aluno = User.objects.create_user(username='aluno2', password='Password123!')
        self.client.force_authenticate(user=aluno)
        pdf = SimpleUploadedFile('aluno.pdf', b'%PDF-1.4 content', content_type='application/pdf')
        res = self.client.post('/api/books/', {
            'title': 'Teste Aluno',
            'author': 'Autor',
            'isbn': '9780132350884',
            'category': self.category.id,
            'pdf_file': pdf
        }, format='multipart')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_delete_category_with_books(self):
        pdf = SimpleUploadedFile('cat.pdf', b'%PDF-1.4 content', content_type='application/pdf')
        Book.objects.create(
            title='Livro Vinculado',
            author='Autor',
            isbn='9788535902775',
            category=self.category,
            pdf_file=pdf,
            uploaded_by=self.user
        )
        res = self.client.delete(f'/api/categories/{self.category.id}/')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
