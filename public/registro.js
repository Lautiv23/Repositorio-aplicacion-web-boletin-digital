// public/registro.js

document.addEventListener('DOMContentLoaded', () => {
    const registrationForm = document.getElementById('registrationForm');

    if (registrationForm) {
        registrationForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const dni = document.getElementById('dni').value.trim();
            const nombre = document.getElementById('nombre').value.trim();
            const apellido = document.getElementById('apellido').value.trim();
            const curso = document.getElementById('curso').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;

            if (password !== confirmPassword) {
                alert('Las contraseñas no coinciden.');
                return;
            }

            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ dni, nombre, apellido, curso, email, password }),
                });

                const data = await response.json();

                if (data.success) {
                    alert(data.message); // Mensaje de éxito del backend
                    window.location.href = 'login.html'; // Redirigir al login
                } else {
                    alert(data.message); // Mensaje de error del backend
                }
            } catch (error) {
                console.error('Error al registrar usuario:', error);
                alert('Ocurrió un error al intentar registrarte. Inténtalo de nuevo más tarde.');
            }
        });
    }
});