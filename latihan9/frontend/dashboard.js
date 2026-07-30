$(document).ready(function () {
  const baseUrl = 'http://localhost:3000/api';
  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  $.ajax({
    url: baseUrl + '/me',
    type: 'GET',
    headers,
    success(response) {
      $('#welcomeUser').text(`Halo, ${response.user.name} (${response.user.email})`);
      refreshAll();
    },
    error() {
      localStorage.removeItem('token');
      alert('Sesi habis atau token tidak valid. Silakan login kembali.');
      window.location.href = 'index.html';
    }
  });

  function refreshAll(category = 'All') {
    fetchBooks(category);
    fetchAuthors();
    fetchCategories();
  }

  function fetchBooks(category = 'All') {
    const url = category === 'All' ? `${baseUrl}/books` : `${baseUrl}/books?category=${encodeURIComponent(category)}`;

    $.ajax({
      url,
      type: 'GET',
      headers,
      success(response) {
        const rows = response.data.length
          ? response.data.map((book, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${book.title}</td>
              <td>${book.author}</td>
              <td><span class="category-badge">${book.category}</span></td>
              <td>
                <button class="btn-edit" data-id="${book.id}" data-title="${book.title}" data-author="${book.author}" data-category="${book.category}">Edit</button>
                <button class="btn-delete" data-id="${book.id}">Hapus</button>
              </td>
            </tr>`).join('')
          : '<tr><td colspan="5">Data buku kosong.</td></tr>';

        $('#bookList').html(rows);
        $('#statsBooks').text(response.data.length);
      },
      error() {
        $('#bookList').html('<tr><td colspan="5">Gagal mengambil data buku.</td></tr>');
      }
    });
  }

  function fetchAuthors() {
    $.ajax({
      url: baseUrl + '/authors',
      type: 'GET',
      headers,
      success(response) {
        const items = response.data.length
          ? response.data.map((author) => `<li>${author}</li>`).join('')
          : '<li>Belum ada penulis.</li>';

        $('#authorList').html(items);
        $('#statsAuthors').text(response.data.length);
      },
      error() {
        $('#authorList').html('<li>Gagal memuat daftar penulis.</li>');
      }
    });
  }

  function fetchCategories() {
    $.ajax({
      url: baseUrl + '/categories',
      type: 'GET',
      headers,
      success(response) {
        const items = response.data.length
          ? response.data.map((category) => `<li>${category}</li>`).join('')
          : '<li>Belum ada kategori.</li>';

        $('#categoryList').html(items);
        const options = ['<option value="All">Semua Kategori</option>']
          .concat(response.data.map((category) => `<option value="${category}">${category}</option>`));

        $('#categoryFilter').html(options.join(''));
      },
      error() {
        $('#categoryList').html('<li>Gagal memuat daftar kategori.</li>');
        $('#categoryFilter').html('<option value="All">Semua Kategori</option>');
      }
    });
  }

  function showToast(message) {
    const toast = $('#toastMessage');
    toast.text(message).addClass('show');
    setTimeout(() => toast.removeClass('show'), 2800);
  }

  function showFormError(selector, message) {
    $(selector).text(message);
  }

  $('#bookForm').on('submit', function (event) {
    event.preventDefault();
    showFormError('#formMessage', '');

    const payload = {
      title: $('#bookTitle').val().trim(),
      author: $('#bookAuthor').val().trim(),
      category: $('#bookCategory').val().trim()
    };

    if (!payload.title || !payload.author || !payload.category) {
      showFormError('#formMessage', 'Judul, penulis, dan kategori harus diisi.');
      return;
    }

    $.ajax({
      url: baseUrl + '/books',
      type: 'POST',
      contentType: 'application/json',
      headers,
      data: JSON.stringify(payload),
      success() {
        showFormError('#formMessage', 'Buku berhasil ditambahkan.').css?.('color', 'green');
        $('#bookForm')[0].reset();
        refreshAll($('#categoryFilter').val() || 'All');
        showToast('Buku berhasil ditambahkan.');
        setTimeout(() => showFormError('#formMessage', ''), 3000);
      },
      error(xhr) {
        const message = xhr.responseJSON?.message || 'Gagal menambahkan buku.';
        showFormError('#formMessage', message);
      }
    });
  });

  $(document).on('click', '.btn-edit', function () {
    const bookId = $(this).data('id');
    $('#editBookId').val(bookId);
    $('#editBookTitle').val($(this).data('title'));
    $('#editBookAuthor').val($(this).data('author'));
    $('#editBookCategory').val($(this).data('category'));
    showFormError('#editMessage', '');
    $('#editFormContainer').show();
    $('html, body').animate({ scrollTop: $(document).height() }, 'slow');
  });

  $('#cancelEdit').on('click', function () {
    $('#editFormContainer').hide();
  });

  $('#editBookForm').on('submit', function (event) {
    event.preventDefault();
    const bookId = $('#editBookId').val();
    const payload = {
      title: $('#editBookTitle').val().trim(),
      author: $('#editBookAuthor').val().trim(),
      category: $('#editBookCategory').val().trim()
    };

    if (!payload.title || !payload.author || !payload.category) {
      showFormError('#editMessage', 'Judul, penulis, dan kategori harus diisi.');
      return;
    }

    $.ajax({
      url: `${baseUrl}/books/${bookId}`,
      type: 'PUT',
      contentType: 'application/json',
      headers,
      data: JSON.stringify(payload),
      success() {
        showFormError('#editMessage', 'Perubahan tersimpan.');
        $('#editFormContainer').hide();
        refreshAll($('#categoryFilter').val() || 'All');
        showToast('Perubahan buku tersimpan.');
      },
      error(xhr) {
        const message = xhr.responseJSON?.message || 'Gagal menyimpan perubahan.';
        showFormError('#editMessage', message);
      }
    });
  });

  $(document).on('click', '.btn-delete', function () {
    const bookId = $(this).data('id');
    if (!confirm('Yakin ingin menghapus buku ini?')) return;

    $.ajax({
      url: `${baseUrl}/books/${bookId}`,
      type: 'DELETE',
      headers,
      success() {
        refreshAll($('#categoryFilter').val() || 'All');
        showToast('Buku berhasil dihapus.');
      },
      error(xhr) {
        const message = xhr.responseJSON?.message || 'Gagal menghapus buku.';
        if (xhr.status === 401 || xhr.status === 403) {
          localStorage.removeItem('token');
          alert('Sesi tidak valid. Silakan login ulang.');
          window.location.href = 'index.html';
        } else {
          alert(message);
        }
      }
    });
  });

  $('#categoryFilter').on('change', function () {
    fetchBooks($(this).val() || 'All');
  });

  $('#logoutBtn').on('click', function () {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
  });
});
