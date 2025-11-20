// LogIn.js - Lógica de registro y login para JAXTEC
document.addEventListener("DOMContentLoaded", function () {
  const token = sessionStorage.getItem("jwt_token");
  const isLoggedIn = !!token;

  // --- Mostrar nombre del usuario logueado ---
  async function mostrarNombreUsuario() {
    if (!isLoggedIn) return;
    try {
      const res = await fetch("http://localhost:3000/api/perfil_usuario", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const userData = await res.json();
        const navbar = document.querySelector(".navbar-collapse");
        if (navbar) {
          const userDiv = document.createElement("div");
          userDiv.className = "ms-auto bienvenido-usuario";
          const welcomeText = document.createElement("span");
          welcomeText.className = "bienvenido-texto";
          welcomeText.textContent = `Bienvenido, ${userData.nombre_usuario || 'usuario'}`;
          userDiv.appendChild(welcomeText);
          navbar.appendChild(userDiv);
        }
      }
    } catch (e) {
      console.warn("Error al obtener información del usuario:", e);
    }
  }
  mostrarNombreUsuario();

  // --- Login ---
  const loginForm = document.getElementById("loginForm");
  const usernameField = document.getElementById("username");
  const passwordField = document.getElementById("password");
  const usernameError = document.getElementById("usernameError");
  const passwordError = document.getElementById("passwordError");
  const registeredMessage = document.getElementById("registeredMessage");

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    hideMessages();

    const username = usernameField.value.trim();
    const password = passwordField.value.trim();
    let hasError = false;

    if (!username) {
      showMessage(usernameError, "Por favor, ingresa tu nombre de usuario.");
      hasError = true;
    }
    if (!password) {
      showMessage(passwordError, "Por favor, ingresa tu contraseña.");
      hasError = true;
    }
    if (hasError) return;

    try {
      const response = await fetch("http://localhost:3000/api/login_usuario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre_usuario: username, contraseña_usuario: password }),
      });

      const result = await response.json();

      if (response.ok) {
        sessionStorage.setItem("id_usuario", result.id_usuario);
        sessionStorage.setItem("usuario", username);
        sessionStorage.setItem("jwt_token", result.token);
        localStorage.setItem("isLoggedIn", "true");

        showMessage(registeredMessage, result.mensaje || "¡Inicio de sesión exitoso!", "green");

        // --- Fusionar carrito temporal ---
        const carritoTemporal = JSON.parse(localStorage.getItem("carritoTemporal"));
        if (carritoTemporal?.length > 0) {
          try {
            const mergeResponse = await fetch("http://localhost:3000/api/carrito/merge", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${result.token}`,
              },
              body: JSON.stringify({ productos: carritoTemporal }),
            });
            if (mergeResponse.ok) {
              console.log("✅ Carrito temporal fusionado con el del usuario.");
              localStorage.removeItem("carritoTemporal");
            } else {
              console.warn("⚠️ No se pudo fusionar el carrito temporal.");
            }
          } catch (err) {
            console.warn("❌ Error al enviar el carrito temporal:", err);
          }
        }

        // --- Obtener rol y redirigir ---
        const perfilResponse = await fetch("http://localhost:3000/api/perfil_usuario", {
          headers: { Authorization: `Bearer ${result.token}` },
        });

        if (perfilResponse.ok) {
          const perfilData = await perfilResponse.json();
          const rol = perfilData.rol_usuario || "";
          setTimeout(() => {
            if (rol === "Administrador") window.location.href = "../HTML/Stock.html";
            else window.location.href = "../HTML/Inicio.html";
          }, 300);
        } else {
          console.warn("No se pudo obtener el rol del usuario.");
          setTimeout(() => window.location.href = "../HTML/Inicio.html", 300);
        }

      } else {
        showMessage(usernameError, result.mensaje || "Usuario o contraseña incorrectos");
      }
    } catch (error) {
      showMessage(usernameError, "Error de conexión con el servidor.");
      console.error("Error en fetch:", error);
    }
  });

  // --- Funciones auxiliares ---
  function hideMessages() {
    [usernameError, passwordError, registeredMessage].forEach(el => {
      if (el) {
        el.style.display = "none";
        el.textContent = "";
      }
    });
  }

  function showMessage(element, message, color = "red") {
    element.textContent = message;
    element.style.color = color;
    element.style.display = "block";
  }

  // --- Registro ---
  const showCreateAccountBtn = document.getElementById("showCreateAccount");
  const createAccountForm = document.getElementById("createAccountForm");
  const registerSuccess = document.getElementById("registerSuccess");
  const registerError = document.getElementById("registerError");
  const quoteBtn = document.getElementById("quoteBtn");
  const quoteError = document.getElementById("quoteError");

  showCreateAccountBtn.addEventListener("click", () => {
    const showing = createAccountForm.style.display === "block";
    createAccountForm.style.display = showing ? "none" : "block";
    showCreateAccountBtn.textContent = showing ? "Crear cuenta" : "Cancelar";
    registerSuccess.style.display = "none";
    registerError.style.display = "none";
    quoteError.style.display = "none";
    clearRegisterErrors();
  });

  function clearRegisterErrors() {
    ["newUsernameError","newPasswordError","phoneError","emailError","addressError"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = "";
    });
  }

  createAccountForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    clearRegisterErrors();
    registerSuccess.style.display = "none";
    registerError.style.display = "none";
    quoteError.style.display = "none";

    let valid = true;
    const newUsername = document.getElementById("newUsername").value.trim();
    const newPassword = document.getElementById("newPassword").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const email = document.getElementById("email").value.trim();
    const address = document.getElementById("address").value.trim();

    if (!newUsername) { document.getElementById("newUsernameError").textContent = "El nombre de usuario es obligatorio."; valid=false; }
    if (!newPassword) { document.getElementById("newPasswordError").textContent = "La contraseña es obligatoria."; valid=false; }
    if (!phone || !/^\d+$/.test(phone)) { document.getElementById("phoneError").textContent = "El teléfono debe ser un número válido."; valid=false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.getElementById("emailError").textContent = "Correo válido es obligatorio."; valid=false; }
    if (!address) { document.getElementById("addressError").textContent = "La dirección es obligatoria."; valid=false; }

    if (!valid) { registerError.style.display="block"; return; }

    try {
      const response = await fetch("http://localhost:3000/api/registrar_usuario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre_usuario: newUsername,
          contraseña_usuario: newPassword,
          teléfono_usuario: phone,
          correo_usuario: email,
          dirección_usuario: address,
        }),
      });

      const text = await response.text();
      if (response.ok) {
        registerSuccess.style.display="block";
        createAccountForm.style.display="none";
        showCreateAccountBtn.textContent="Crear cuenta";
        createAccountForm.reset();
      } else {
        registerError.textContent = text || "Error al registrar usuario.";
        registerError.style.display="block";
      }
    } catch (error) {
      registerError.textContent = "Error de conexión con el servidor.";
      registerError.style.display="block";
    }
  });

  // --- Redirección a Inicio ---
  if (quoteBtn) {
    quoteBtn.addEventListener("click", () => {
      if (localStorage.getItem("isLoggedIn") === "true") window.location.href = "Inicio.html";
      else quoteError.style.display="block";
    });
  }

  // --- Funcionalidad del Modal de Recuperación ---
  (function(){
    const forgotBtn = document.getElementById('forgotPasswordBtn');
    const modal = document.getElementById('forgotModal');
    const closeBtn = document.getElementById('forgotCloseBtn');
    const cancelBtn = document.getElementById('cancelForgot');
    const sendBtn = document.getElementById('sendForgot');
    const input = document.getElementById('forgotUsername');
    const sendEmailMessage = document.getElementById('sendEmailMessage');

    function showModal() {
      modal.classList.add('show');
      modal.setAttribute('aria-hidden', 'false');
      input.focus();
      sendEmailMessage.textContent = "";
      input.value = ""; // Limpiar input al abrir
    }

    function hideModal() {
      modal.classList.remove('show');
      modal.setAttribute('aria-hidden', 'true');
      input.value = ""; // Limpiar input al cerrar
      sendEmailMessage.textContent = ""; // Limpiar mensaje al cerrar
    }

    // SOLO el botón de "¿Olvidaste tu contraseña?" debe abrir el modal
    if (forgotBtn) {
      forgotBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation(); // Evitar propagación del evento
        showModal();
      });
    }

    // Cerrar modal con los botones X y Cancelar
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideModal();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideModal();
      });
    }

    // Cerrar con Escape solo si el modal está visible
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('show')) {
        e.preventDefault();
        hideModal();
      }
    });

    // Cerrar al hacer clic en el overlay (fondo), no en el contenido del modal
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        hideModal();
      }
    });

    // Función para enviar correo de recuperación
    if (sendBtn) {
      sendBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const username = input.value.trim();
        if (!username) {
          sendEmailMessage.style.color = 'red';
          sendEmailMessage.textContent = 'Por favor ingresa tu nombre de usuario.';
          input.focus();
          return;
        }

        try {
          const res = await fetch('http://localhost:3000/api/enviar_correo_recuperacion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre_usuario: username })
          });

          const data = await res.json();
          sendEmailMessage.style.color = res.ok ? 'green' : 'red';
          sendEmailMessage.textContent = data.mensaje || (res.ok ? 'Correo enviado correctamente.' : 'No se pudo enviar el correo.');

          if (res.ok) {
            setTimeout(() => {
              hideModal();
            }, 2500);
          }

        } catch (err) {
          console.error(err);
          sendEmailMessage.style.color = 'red';
          sendEmailMessage.textContent = 'Error de conexión al intentar enviar el correo.';
        }
      });
    }
  })();

  // --- Funcionalidad Mostrar/Ocultar Contraseña ---
  (function(){
    // Mostrar/Ocultar contraseña login
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('togglePassword');
    
    const eyeOpenSVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>`;
    
    const eyeClosedSVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="m9.88 9.88a3 3 0 1 0 4.24 4.24"></path>
      <path d="m21.64 13.18-1.36-1.18a16.7 16.7 0 0 0 3.72-4.18-16.7 16.7 0 0 0-5.64-4.32l-1.28 1.28"></path>
      <path d="m6.36 10.82 1.36 1.18a16.7 16.7 0 0 1-3.72 4.18 16.7 16.7 0 0 1 5.64 4.32l1.28-1.28"></path>
      <path d="m2 2 20 20"></path>
    </svg>`;
    
    if (togglePassword) {
      togglePassword.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;
        togglePassword.innerHTML = type === 'password' ? eyeOpenSVG : eyeClosedSVG;
      });
    }

    // Mostrar/Ocultar contraseña registro
    const newPasswordInput = document.getElementById('newPassword');
    const toggleNewPassword = document.getElementById('toggleNewPassword');
    if (toggleNewPassword) {
      toggleNewPassword.addEventListener('click', () => {
        const type = newPasswordInput.type === 'password' ? 'text' : 'password';
        newPasswordInput.type = type;
        toggleNewPassword.innerHTML = type === 'password' ? eyeOpenSVG : eyeClosedSVG;
      });
    }
  })();

});