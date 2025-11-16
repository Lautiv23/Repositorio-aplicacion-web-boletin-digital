// public/login.js - Frontend para manejar el login y bloquear usuarios pendientes

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const dni = document.getElementById('dni').value;
            const password = document.getElementById('password').value;

            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ dni, password }),
                });

                const data = await response.json(); // Siempre intenta leer el JSON de la respuesta

                if (response.ok) { // <--- ¡Esta es la verificación clave! Si el servidor respondió con un código 2xx (éxito)
                    alert(`Bienvenido, ${data.userName}. Accediendo como ${data.role}.`);
                    
                    // Almacenar datos en sessionStorage
                    sessionStorage.setItem('userId', data.userId);
                    sessionStorage.setItem('userRole', data.role);
                    sessionStorage.setItem('userName', data.userName); 

                    // Redirigir según el rol
                    switch (data.role) {
                        case 'estudiante':
                            // ¡ATENCIÓN! Verifica que este nombre de archivo coincida EXACTAMENTE con tu HTML
                            window.location.href = 'estudiante.html'; 
                            break;
                        case 'alumnado': 
                            window.location.href = 'alumnado.html'; 
                            break;
                        case 'administrador':
                            window.location.href = 'admin.html';
                            break;
                        default:
                            alert('Rol de usuario no reconocido. Contacta a la administración.');
                            sessionStorage.clear(); // Limpiar sesión si el rol es desconocido
                            break;
                    }
                } else { 
                    // <--- ¡Esto maneja las respuestas no-2xx, como el 403 Forbidden!
                    // `data.message` contendrá el mensaje de error del backend
                    alert(data.message || 'Error desconocido al iniciar sesión. Inténtalo de nuevo.'); 
                }
            } catch (error) {
                console.error('Error de red o del servidor al iniciar sesión:', error);
                alert('Ocurrió un error de conexión. Asegúrate de que el servidor esté funcionando y que tu conexión a internet sea estable.');
            }
        });
    }
});