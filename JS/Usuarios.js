document.addEventListener("DOMContentLoaded", async function () {
  const token = sessionStorage.getItem("jwt_token");
  const isLoggedIn = !!token;

  if (!isLoggedIn) {
    alert("Debes iniciar sesión");
    return;
  }

  // --- Mostrar nombre del usuario logueado ---
  async function mostrarNombreUsuario() {
    try {
      const res = await fetch("http://localhost:3000/api/perfil_usuario", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;

      const userData = await res.json();
      const navbar = document.querySelector(".navbar-collapse");
      if (navbar && !document.querySelector(".bienvenido-usuario")) {
        const userDiv = document.createElement("div");
        userDiv.className = "ms-auto bienvenido-usuario";
userDiv.innerHTML = `<span style="color:#ffc107; font-weight:bold; font-size:0.85rem;">Bienvenido, ${userData.nombre_usuario || "usuario"}</span>`;
        navbar.appendChild(userDiv);
      }
    } catch (e) {
      console.error("Error al obtener información del usuario:", e);
    }
  }
  mostrarNombreUsuario();

  // --- Cargar usuarios ---
  const usuariosTableBody = document.getElementById("usuariosTableBody");

  async function cargarUsuarios() {
    try {
      const res = await fetch("http://localhost:3000/api/usuarios", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error(await res.text());

      const usuarios = await res.json();
      usuariosTableBody.innerHTML = "";

      if (!usuarios.length) {
        usuariosTableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">No hay usuarios registrados</td></tr>`;
        return;
      }

      usuarios.forEach((usuario) => {
        const hash = usuario.contrasena_usuario || "";
        const hashVisible = hash.length > 10 ? hash.slice(0, 10) + "..." : hash;

        usuariosTableBody.innerHTML += `
          <tr>
            <td>${usuario.id_usuario}</td>
            <td>${usuario.nombre_usuario}</td>
            <td class="password-cell" data-password="${hash}">${hashVisible}</td>
            <td>${usuario.teléfono_usuario}</td>
            <td>${usuario.direccion_usuario}</td>
            <td>${usuario.correo_usuario}</td>
            <td>${usuario.rol_usuario}</td>
            <td class="acciones-cell sticky-column">
              <button class="btn-modificar" data-id="${usuario.id_usuario}">Modificar</button>
              <button class="btn-eliminar" data-id="${usuario.id_usuario}">Eliminar</button>
            </td>
          </tr>`;
      });
    } catch (err) {
      console.error("Error al cargar usuarios:", err);
      usuariosTableBody.innerHTML = `<tr><td colspan="8" class="text-center text-danger">Error al cargar los usuarios</td></tr>`;
    }
  }
  cargarUsuarios();

  // --- Modales ---
  const modalPassword = document.getElementById("passwordModal");
  const modalModificar = document.getElementById("modificarModal");
  const modalEliminar = document.getElementById("eliminarModal");
  const modalText = document.getElementById("passwordModalText");

  // Cerrar modales
  document.querySelectorAll(".modal-close").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest(".modal-overlay").classList.remove("active");
    });
  });

  // Delegación de eventos en la tabla
  usuariosTableBody.addEventListener("click", (e) => {
    const target = e.target;

    // Mostrar contraseña
    if (target.classList.contains("password-cell")) {
      modalText.textContent = target.dataset.password || "No disponible";
      modalPassword.classList.add("active");
      return;
    }

    // Modificar usuario
    if (target.classList.contains("btn-modificar")) {
      const id = target.dataset.id;
      let modificarId = document.getElementById("modificarId");
      if (!modificarId) {
        modificarId = document.createElement("span");
        modificarId.id = "modificarId";
        modificarId.style.display = "none";
        modalModificar.appendChild(modificarId);
      }
      modificarId.textContent = id;
      modalModificar.classList.add("active");
      return;
    }

    // Eliminar usuario
    if (target.classList.contains("btn-eliminar")) {
      const id = target.dataset.id;
      document.getElementById("eliminarId").textContent = id;
      modalEliminar.classList.add("active");
      return;
    }
  });

  // --- Formulario modificar ---
  const modificarForm = document.getElementById("modificarForm");
  modificarForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("modificarId").textContent;
    const inputs = modificarForm.querySelectorAll(".modal-input");

    const updatedUser = {
      nombre_usuario: inputs[0].value,
      correo_usuario: inputs[1].value,
      teléfono_usuario: inputs[2].value,
    };

    try {
      const res = await fetch(`http://localhost:3000/api/usuarios/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedUser),
      });

      if (!res.ok) throw new Error(await res.text());

      alert("✅ Usuario actualizado correctamente");
      modalModificar.classList.remove("active");
      inputs.forEach((input) => (input.value = ""));
      cargarUsuarios();
    } catch (err) {
      console.error(err);
      alert(`❌ No se pudo actualizar el usuario:\n${err.message}`);
    }
  });

  // --- Confirmar eliminación ---
  const confirmarEliminar = document.getElementById("confirmarEliminar");
  confirmarEliminar.addEventListener("click", async () => {
    const id = document.getElementById("eliminarId").textContent;

    try {
      const res = await fetch(`http://localhost:3000/api/usuarios/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error(await res.text());

      alert("🗑️ Usuario eliminado correctamente");
      modalEliminar.classList.remove("active");
      cargarUsuarios();
    } catch (err) {
      console.error(err);
      alert(`❌ No se pudo eliminar el usuario:\n${err.message}`);
    }
  });
});
