document.addEventListener("DOMContentLoaded", function () {
  const token = sessionStorage.getItem("jwt_token");
  const isLoggedIn = !!token;

  // --- Mostrar el nombre del usuario en la navbar ---
  async function mostrarNombreUsuario() {
    if (!isLoggedIn) return;
    try {
      const res = await fetch("http://localhost:3000/api/perfil_usuario", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Error al obtener usuario");
      const userData = await res.json();

      const navbar = document.querySelector(".navbar-collapse");
      if (navbar && !document.querySelector(".bienvenido-usuario")) {
        const userDiv = document.createElement("div");
        userDiv.className = "ms-auto bienvenido-usuario";
        const welcomeText = document.createElement("span");
        welcomeText.className = "bienvenido-texto";
        welcomeText.textContent = `Bienvenido, ${userData.nombre_usuario || 'usuario'}`;
        userDiv.appendChild(welcomeText);
        navbar.appendChild(userDiv);
      }
    } catch (e) {
      console.warn("Error al obtener información del usuario:", e);
    }
  }
  mostrarNombreUsuario();

  // --- Cargar datos del usuario ---
  async function cargarPerfilUsuario() {
    if (!isLoggedIn) return;
    try {
      const res = await fetch("http://localhost:3000/api/perfil_usuario", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("No se pudo obtener el perfil");
      const usuario = await res.json();

      const infoDiv = document.getElementById("infoUsuarioPerfil");
      if (infoDiv) {
        infoDiv.innerHTML = `
          <h4>Datos del usuario</h4>
          <p><strong>Nombre:</strong> ${usuario.nombre_usuario}</p>
          <p><strong>Correo:</strong> ${usuario.correo_usuario}</p>
          <p><strong>Teléfono:</strong> ${usuario.teléfono_usuario}</p>
          <p><strong>Dirección:</strong> ${usuario.dirección_usuario}</p>
        `;
      }
    } catch (e) {
      const infoDiv = document.getElementById("infoUsuarioPerfil");
      if (infoDiv) infoDiv.innerHTML = '<div class="alert alert-danger">Error al cargar datos de usuario.</div>';
    }
  }
  cargarPerfilUsuario();

  // --- Función para obtener color de estado ---
  function getEstadoColor(estado) {
    const colores = { 'Pendiente': 'warning', 'Completado': 'success', 'Cancelado': 'danger' };
    return colores[estado] || 'secondary';
  }

  // --- Función para obtener color de estado del vehículo ---
  function getEstadoVehiculoColor(estado) {
    const colores = { 
      'Excelente': 'success', 
      'Bueno': 'primary', 
      'Regular': 'warning', 
      'Malo': 'danger',
      'Nuevo': 'success',
      'Usado': 'info'
    };
    return colores[estado] || 'secondary';
  }

  // --- Cargar pedidos del usuario ---
  async function cargarPedidosUsuario() {
    if (!isLoggedIn) return;
    try {
      const res = await fetch("http://localhost:3000/api/pedidos_usuario", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("No se pudo obtener los pedidos");
      const pedidos = await res.json();

      const tablaPedidos = document.getElementById("tablaPedidos");
      if (!tablaPedidos) return;

      if (pedidos.length === 0) {
        tablaPedidos.innerHTML = `<tr><td colspan="4" class="text-center">No tienes pedidos realizados</td></tr>`;
        return;
      }

      tablaPedidos.innerHTML = pedidos.map(pedido => `
        <tr>
          <td>${new Date(pedido.fecha_pedido).toLocaleDateString()}</td>
          <td><span class="badge bg-${getEstadoColor(pedido.estado_pedido)}">${pedido.estado_pedido}</span></td>
          <td>$${pedido.precio_total.toLocaleString()}</td>
          <td><button class="btn btn-sm btn-primary" onclick="verDetallesPedido(${pedido.id_pedido})">Ver detalles</button></td>
        </tr>
      `).join('');
    } catch (e) {
      const tablaPedidos = document.getElementById("tablaPedidos");
      if (tablaPedidos) tablaPedidos.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Error al cargar los pedidos</td></tr>`;
    }
  }
  cargarPedidosUsuario();

  // --- Cargar cotizaciones del usuario en tabla ---
  async function cargarCotizacionesTabla() {
    if (!isLoggedIn) return;
    try {
      const res = await fetch("http://localhost:3000/api/cotizacion", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("No se pudo obtener las cotizaciones");
      const cotizaciones = await res.json();

      // Guardar las cotizaciones globalmente para el modal
      window.cotizacionesData = cotizaciones;

      const tablaCotizaciones = document.getElementById("tablaCotizaciones");
      if (!tablaCotizaciones) return;

      if (cotizaciones.length === 0) {
        tablaCotizaciones.innerHTML = `<tr><td colspan="5" class="text-center">No tienes cotizaciones realizadas</td></tr>`;
        return;
      }

      tablaCotizaciones.innerHTML = cotizaciones.map(cotizacion => {
        const fecha = cotizacion.fecha_cotización ? new Date(cotizacion.fecha_cotización).toLocaleDateString() : 'N/A';
        const estadoCotizacion = cotizacion.estado_cotización || 'N/A';
        const estadoColor = getEstadoColor(estadoCotizacion); // Usar la misma función que pedidos
        
        return `
          <tr>
            <td>${fecha}</td>
            <td><span class="badge bg-${estadoColor}">${estadoCotizacion}</span></td>
            <td>${cotizacion.modelo_vehículo || 'N/A'}</td>
            <td>${cotizacion.tipo_combustible || 'N/A'}</td>
            <td><button class="btn btn-sm btn-primary" onclick="mostrarDetallesCotizacion(${cotizacion.id_cotización})">Ver detalles</button></td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      const tablaCotizaciones = document.getElementById("tablaCotizaciones");
      if (tablaCotizaciones) tablaCotizaciones.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Error al cargar las cotizaciones</td></tr>`;
    }
  }
  cargarCotizacionesTabla();

  // --- Ver detalles de un pedido ---
  window.verDetallesPedido = async function(idPedido) {
    try {
      const res = await fetch(`http://localhost:3000/api/pedidos/${idPedido}/detalles`, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.mensaje || 'Error al obtener los detalles del pedido');
        return;
      }

      const detallesTabla = document.getElementById('detallesPedidoTabla');
      if (detallesTabla) {
        detallesTabla.innerHTML = data.map(detalle => `
          <tr>
            <td>${detalle.nombre_artículo}</td>
            <td>${detalle.cantidad_pedido}</td>
            <td>$${detalle.precio_unitario.toLocaleString()}</td>
            <td>$${(detalle.cantidad_pedido * detalle.precio_unitario).toLocaleString()}</td>
          </tr>
        `).join('');
      }

      const modal = new bootstrap.Modal(document.getElementById('detallesPedidoModal'));
      modal.show();
    } catch (e) {
      alert('Error al cargar los detalles del pedido');
    }
  };

  // --- Ver detalles de una cotización ---
  window.mostrarDetallesCotizacion = function(idCotizacion) {
    // Buscar la cotización en los datos guardados globalmente
    const cotizacion = window.cotizacionesData?.find(c => c.id_cotización === idCotizacion);
    
    if (!cotizacion) {
      alert('No se encontró la información de la cotización');
      return;
    }

    const detallesContenido = document.getElementById('detallesCotizacionContenido');
    if (detallesContenido) {
      const fecha = cotizacion.fecha_cotización ? new Date(cotizacion.fecha_cotización).toLocaleDateString() : 'N/A';
      detallesContenido.innerHTML = `
        <div class="row">
          <div class="col-md-6">
            <p><strong>Placa:</strong> ${cotizacion.placa_vehículo || 'N/A'}</p>
            <p><strong>Modelo:</strong> ${cotizacion.modelo_vehículo || 'N/A'}</p>
            <p><strong>Año:</strong> ${cotizacion.año_vehículo || 'N/A'}</p>
            <p><strong>Estado del Vehículo:</strong> ${cotizacion.estado_vehículo || 'N/A'}</p>
            <p><strong>Kilometraje:</strong> ${cotizacion.kilometraje_vehículo || 'N/A'} km</p>
          </div>
          <div class="col-md-6">
            <p><strong>Ubicación:</strong> ${cotizacion.ubicación_vehículo || 'N/A'}</p>
            <p><strong>Fecha:</strong> ${fecha}</p>
            <p><strong>Estado Cotización:</strong> ${cotizacion.estado_cotización || 'N/A'}</p>
            <p><strong>Tipo de Combustible:</strong> ${cotizacion.tipo_combustible || 'N/A'}</p>
            <p><strong>Comentarios:</strong> ${cotizacion.comentarios_cotización || 'Sin comentarios'}</p>
          </div>
        </div>
      `;
    }

    const modal = new bootstrap.Modal(document.getElementById('detallesCotizacionModal'));
    modal.show();
  };

  // --- Cotizaciones del usuario con token ---
  const btnMisCotizaciones = document.getElementById('btnMisCotizaciones');
  if (btnMisCotizaciones) {
    btnMisCotizaciones.addEventListener('click', async function() {
      const misCotizacionesDiv = document.getElementById('misCotizaciones');  
      const listaCotizacionesDiv = document.getElementById('listaCotizaciones');
      
      // Mostrar la sección y hacer scroll hacia ella
      misCotizacionesDiv.style.display = 'block';
      misCotizacionesDiv.scrollIntoView({ behavior: "smooth", block: "center" });
      
      listaCotizacionesDiv.innerHTML = 'Cargando...';

      try {
        // Usar el endpoint correcto para cotizaciones del usuario logueado
        const response = await fetch(`http://localhost:3000/api/cotizacion`, {
          headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (!response.ok) {
          throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const cotizaciones = await response.json();

        if (cotizaciones.length === 0) {
          listaCotizacionesDiv.innerHTML = '<em>No tienes cotizaciones registradas.</em>';
          return;
        }

        listaCotizacionesDiv.innerHTML = cotizaciones.map(cotizacion => {
          // Formatear fecha si existe
          let fechaFormateada = cotizacion.fecha_cotización;
          if (fechaFormateada) {
            try {
              const fecha = new Date(fechaFormateada);
              fechaFormateada = fecha.toLocaleDateString('es-ES');
            } catch (e) {
              console.warn("Error al formatear fecha:", e);
            }
          }
          
          return `
          <div class="card mb-2">
            <div class="card-body">
              <strong>Placa:</strong> ${cotizacion.placa_vehículo || 'N/A'} |
              <strong>Modelo:</strong> ${cotizacion.modelo_vehículo || 'N/A'} |
              <strong>Fecha:</strong> ${fechaFormateada || 'N/A'}
            </div>
          </div>
        `;
        }).join('');
      } catch (err) {
        listaCotizacionesDiv.innerHTML = '<span style="color:red;">Error al cargar cotizaciones.</span>';
        console.error("[MisCotizaciones] Error al cargar cotizaciones:", err);
      }
    });
  }

 

  // Función global para eliminar una cotización específica
  window.eliminarCotizacion = async function(id_cotización) {
    if (!confirm('¿Seguro que deseas eliminar esta cotización?')) return;
    try {
      const response = await fetch(`http://localhost:3000/api/cotizacion/${id_cotización}`, { 
        method: 'DELETE',
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (response.ok) {
        alert('Cotización eliminada correctamente');
        // Actualizar la lista de cotizaciones
        const btnMisCotizaciones = document.getElementById('btnMisCotizaciones');
        if (btnMisCotizaciones) btnMisCotizaciones.click();
      } else {
        const errorText = await response.text().catch(() => '');
        alert(`No se pudo eliminar la cotización: ${errorText || response.statusText}`);
      }
    } catch (err) {
      alert('Error de conexión al servidor');
      console.error("[MisCotizaciones] Error al eliminar cotización:", err);
    }
  };

  // Configurar acceso al formulario de cotización
  const formularioLinks = document.querySelectorAll('a[href="Formulario.html"]');
  formularioLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      if (!isLoggedIn) {
        e.preventDefault();
        alert("Atención: Debes iniciar sesión.");
      }
      // Si está logueado, se permite ir al formulario normalmente
    });
  });

  // --- Funcionalidad del botón cerrar sesión ---
  const btnCerrarSesion = document.querySelector('.btn-logout');
  if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener('click', async function() {
      // Mostrar confirmación antes de cerrar sesión
      const confirmar = confirm('¿Estás seguro de que quieres cerrar sesión?');
      
      if (confirmar) {
        try {
          // Primero, eliminar la sesión del servidor/base de datos
          if (token) {
            try {
              const response = await fetch('http://localhost:3000/api/logout', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                }
              });

              if (!response.ok) {
                console.warn('Error al cerrar sesión en el servidor:', response.statusText);
                // Continuamos con el logout local aunque falle el servidor
              }
            } catch (serverError) {
              console.warn('Error de conexión al cerrar sesión en servidor:', serverError);
              // Continuamos con el logout local aunque falle la conexión
            }
          }

          // Eliminar el token y datos locales
          sessionStorage.removeItem('jwt_token');
          sessionStorage.removeItem('usuario_data');
          localStorage.removeItem('usuario_logueado');
          
          // Mostrar mensaje de confirmación
          alert('Sesión cerrada correctamente');
          
          // Redirigir a la página de inicio
          window.location.href = 'Inicio.html';
          
        } catch (error) {
          console.error('Error al cerrar sesión:', error);
          alert('Error al cerrar sesión. Inténtalo de nuevo.');
        }
      }
    });
  }
});
