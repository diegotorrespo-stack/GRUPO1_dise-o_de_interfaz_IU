document.addEventListener("DOMContentLoaded", function () {
    const sidebar = document.getElementById("sidebar");
    const zonaDerecha = document.getElementById("zona-derecha");
    const btnMenu = document.getElementById("btn-hamburguesa");
    const fondoOscuro = document.getElementById("fondo-oscuro");

    if (btnMenu && sidebar) {
        btnMenu.addEventListener("click", function () {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle("abierto-movil");
                fondoOscuro.classList.toggle("visible");
            } else {
                sidebar.classList.toggle("oculto");
                zonaDerecha.classList.toggle("pantalla-completa");
            }
        });
    }

    if (fondoOscuro) {
        fondoOscuro.addEventListener("click", function () {
            sidebar.classList.remove("abierto-movil");
            fondoOscuro.classList.remove("visible");
        });
    }

});
