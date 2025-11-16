// public/admin.js

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Verificación de Rol y Sesión
    const userRole = sessionStorage.getItem('userRole');
    const userName = sessionStorage.getItem('userName');

    if (userRole !== 'administrador') {
        alert('Acceso denegado. Por favor, inicia sesión como Administrador.');
        window.location.href = 'login.html';
        return;
    }
    
    // --- 2. Inicialización de Elementos de la Interfaz ---
    const tableBody = document.getElementById('userTableBody');
    const userSearchInput = document.getElementById('userSearchInput');
    const logoutBtn = document.getElementById('logoutBtn');
    
    // Elementos del Modal
    const modal = document.getElementById('editUserModal');
    const closeButton = document.querySelector('.close-button');
    const editForm = document.getElementById('editUserForm');
    const editRolSelect = document.getElementById('editRol'); 
    const editEstadoSelect = document.getElementById('editEstado'); // Selector de estado en el modal


    // Mostrar nombre de usuario
    const adminNameElement = document.getElementById('adminName');
    if (adminNameElement && userName) {
        adminNameElement.textContent = `Hola, ${userName.split(' ')[0]}`;
    } else if (adminNameElement) {
        adminNameElement.textContent = `Hola, Admin`;
    }

    // Botón de cerrar sesión
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            sessionStorage.clear();
            window.location.href = 'login.html';
        });
    }

    // -----------------------------------------------------
    // FUNCIÓN DE UTILIDAD: ELIMINAR ACENTOS
    // -----------------------------------------------------
    function removeAccents(str) {
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    
    // -----------------------------------------------------
    // FUNCIÓN PRINCIPAL PARA OBTENER Y RENDERIZAR USUARIOS
    // -----------------------------------------------------
    async function renderUsers(filterText = '') {
        tableBody.innerHTML = '<tr><td colspan="7">Cargando usuarios...</td></tr>';

        try {
            const response = await fetch('/api/admin/users');
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            
            const data = await response.json();

            if (data.success) {
                const users = data.users;
                const normalizedFilter = removeAccents(filterText).toLowerCase();

                // Lógica de filtrado
                const filteredUsers = users.filter(user => {
                    const normalizedName = removeAccents(user.nombre).toLowerCase();
                    const normalizedApellido = removeAccents(user.apellido).toLowerCase();
                    const normalizedEmail = removeAccents(user.email).toLowerCase();
                    
                    return user.dni.includes(filterText) || 
                           normalizedName.includes(normalizedFilter) ||
                           normalizedApellido.includes(normalizedFilter) ||
                           normalizedEmail.includes(normalizedFilter);
                });

                // Actualizar tarjetas de resumen
                document.getElementById('totalUsersCount').textContent = users.length;
                document.getElementById('studentCount').textContent = users.filter(u => u.rol === 'estudiante').length;
                document.getElementById('alumnadoCount').textContent = users.filter(u => u.rol === 'alumnado').length;
                document.getElementById('pendingRegistrationsCount').textContent = users.filter(u => u.estado === 'pendiente').length;


                tableBody.innerHTML = '';
                if (filteredUsers.length > 0) {
                    filteredUsers.forEach(user => {
                        const row = tableBody.insertRow();
                        row.insertCell().textContent = user.dni;
                        row.insertCell().textContent = `${user.nombre} ${user.apellido}`;
                        row.insertCell().textContent = user.email;
                        row.insertCell().textContent = user.curso || '-';
                        row.insertCell().textContent = user.rol;
                        
                        // Celda de Estado (con color según el estado)
                        const estadoCell = row.insertCell();
                        estadoCell.textContent = user.estado || 'aprobado'; 
                        if (user.estado === 'aprobado') {
                            estadoCell.style.color = '#28a745'; // Verde
                        } else if (user.estado === 'pendiente') {
                            estadoCell.style.color = '#ffc107'; // Naranja/Amarillo
                        } else if (user.estado === 'rechazado') {
                            estadoCell.style.color = '#dc3545'; // Rojo
                        } else {
                            estadoCell.style.color = '#6c757d'; // Gris
                        }


                        const actionCell = row.insertCell();
                        actionCell.innerHTML = `
                            <button class="action-btn edit-btn" data-id="${user.id}">Editar</button>
                            <button class="action-btn delete-btn" data-id="${user.id}">Eliminar</button>
                        `;
                    });
                } else {
                    tableBody.innerHTML = '<tr><td colspan="7">No se encontraron usuarios.</td></tr>';
                }
            } else {
                tableBody.innerHTML = `<tr><td colspan="7">Error: ${data.message || 'No se pudieron cargar los datos.'}</td></tr>`;
            }
        } catch (error) {
            console.error('Error al obtener usuarios:', error);
            tableBody.innerHTML = '<tr><td colspan="7">Error de conexión al servidor.</td></tr>';
        }
    }

    // -----------------------------------------------------
    // FUNCIÓN PARA ABRIR EL MODAL Y CARGAR DATOS
    // -----------------------------------------------------
    async function openEditModal(userId) {
        try {
            const response = await fetch('/api/admin/users');
            const data = await response.json();
            
            if (!data.success) throw new Error(data.message);

            const user = data.users.find(u => u.id == userId);
            
            if (user) {
                // Llenar los campos del modal
                document.getElementById('editUserId').value = user.id;
                document.getElementById('editDni').value = user.dni;
                document.getElementById('editNombre').value = user.nombre;
                document.getElementById('editApellido').value = user.apellido;
                document.getElementById('editEmail').value = user.email;
                document.getElementById('editCurso').value = user.curso || '';
                document.getElementById('editRol').value = user.rol;
                document.getElementById('editEstado').value = user.estado || 'aprobado'; // Cargar estado
                
                modal.style.display = 'block'; // Mostrar el recuadro
            } else {
                alert('Usuario no encontrado.');
            }

        } catch (error) {
            console.error('Error al cargar datos del usuario para edición:', error);
            alert('Error al obtener datos del servidor para edición.');
        }
    }


    // -----------------------------------------------------
    // INICIALIZACIÓN Y MANEJO DE EVENTOS
    // -----------------------------------------------------
    renderUsers(''); // Carga inicial de usuarios

    // Búsqueda
    userSearchInput.addEventListener('input', (e) => {
        renderUsers(e.target.value);
    });

    // Delegación de eventos para botones de acción (Editar y Eliminar)
    tableBody.addEventListener('click', async (e) => {
        const target = e.target;
        const id = target.dataset.id;
        
        if (!id) return;

        if (target.classList.contains('delete-btn')) {
            if (confirm(`¿Seguro que quieres eliminar este usuario? Esta acción es irreversible.`)) {
                try {
                    const response = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
                    const data = await response.json();
                    if (data.success) {
                        alert(data.message);
                        renderUsers(userSearchInput.value); 
                    } else {
                        alert(data.message);
                    }
                } catch (error) {
                    console.error('Error al eliminar usuario:', error);
                    alert('Error de conexión al servidor al eliminar usuario.');
                }
            }
        } else if (target.classList.contains('edit-btn')) {
            openEditModal(id); // Abrir el recuadro de edición
        }
    });

    // Eventos para cerrar el modal
    if (closeButton) {
        closeButton.onclick = function() { modal.style.display = 'none'; }
    }
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    }

    // Manejo del SUBMIT del formulario de edición (PUT)
    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const userId = document.getElementById('editUserId').value;
        
        const updatedData = {
            dni: document.getElementById('editDni').value.trim(),
            nombre: document.getElementById('editNombre').value.trim(),
            apellido: document.getElementById('editApellido').value.trim(),
            email: document.getElementById('editEmail').value.trim(),
            curso: document.getElementById('editCurso').value.trim() || null,
            rol: document.getElementById('editRol').value,
            estado: document.getElementById('editEstado').value, // Enviar estado
        };

        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData),
            });
            const data = await response.json();
            
            if (data.success) {
                alert(data.message);
                modal.style.display = 'none';
                renderUsers(userSearchInput.value); // Recargar la tabla
            } else {
                alert(data.message);
            }
        } catch (error) {
            console.error('Error al guardar cambios del usuario:', error);
            alert('Error de conexión al servidor al actualizar el usuario.');
        }
    });
});