const CLAVE_CARRITO = "playstation5-carrito";
const CLAVE_COMPRAS = "playstation5-compras";
let carrito = [];

function cargarCarrito() {
    const datos = localStorage.getItem(CLAVE_CARRITO);
    if (datos === null) {
        return [];
    }

    const productos = JSON.parse(datos);
    const esProductoValido = (producto) =>
        producto &&
        typeof producto.id === "string" &&
        typeof producto.nombre === "string" &&
        Number.isFinite(producto.precio) &&
        producto.precio >= 0 &&
        Number.isSafeInteger(producto.cantidad) &&
        producto.cantidad > 0;

    if (!Array.isArray(productos) || !productos.every(esProductoValido)) {
        throw new Error("Los datos guardados del carrito no son válidos.");
    }

    return productos;
}

function guardarCarrito() {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
}

function formatoPrecio(centavos) {
    return (centavos / 100).toFixed(2);
}

function mostrarMensaje(mensaje) {
    const elemento = document.getElementById("carrito-mensaje");
    if (elemento) {
        elemento.textContent = mensaje;
    }
}

function prepararCorreoCompra(correo, nombre, productos, totalCentavos) {
    const resumenProductos = productos.map((producto) => {
        const precioCentavos = Math.round(producto.precio * 100);
        const totalProducto = precioCentavos * producto.cantidad;
        return `- ${producto.nombre}: ${producto.cantidad} x $${formatoPrecio(precioCentavos)} = $${formatoPrecio(totalProducto)}`;
    });
    const asunto = `¡Gracias por tu compra, ${nombre}!`;
    const cuerpo = [
        `Hola ${nombre},`,
        "",
        `¡Felicidades por tu compra! Gracias por elegir nuestra tienda.`,
        "",
        "Resumen de compra:",
        ...resumenProductos,
        `Total: $${formatoPrecio(totalCentavos)}`,
        "",
        "¡Esperaremos tu próxima compra!",
        "",
        "Saludos,",
        "Play Station 5 Tienda"
    ].join("\n");
    const enlace = document.createElement("a");
    enlace.href = `mailto:${encodeURIComponent(correo)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    enlace.textContent = "Abrir el borrador de correo";

    const mensaje = document.getElementById("carrito-mensaje");
    if (mensaje) {
        mensaje.replaceChildren(
            document.createTextNode("Se guardó la compra. Revisa el borrador y pulsa Enviar en tu programa de correo. "),
            enlace
        );
        enlace.click();
    }
}

function renderizarCarrito() {
    const cuerpo = document.getElementById("carrito-items");
    const totalElemento = document.getElementById("carrito-total");
    if (!cuerpo || !totalElemento) {
        return;
    }

    cuerpo.replaceChildren();
    let totalCentavos = 0;

    if (carrito.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 5;
        celda.textContent = "Tu carrito está vacío.";
        fila.append(celda);
        cuerpo.append(fila);
    }

    carrito.forEach((producto) => {
        const fila = document.createElement("tr");
        const precioCentavos = Math.round(producto.precio * 100);
        const totalProducto = precioCentavos * producto.cantidad;
        totalCentavos += totalProducto;

        const nombre = document.createElement("td");
        nombre.textContent = producto.nombre;

        const precio = document.createElement("td");
        precio.textContent = `$${formatoPrecio(precioCentavos)}`;

        const cantidadCelda = document.createElement("td");
        const cantidad = document.createElement("input");
        cantidad.type = "number";
        cantidad.min = "1";
        cantidad.step = "1";
        cantidad.value = String(producto.cantidad);
        cantidad.className = "form-control";
        cantidad.setAttribute("aria-label", `Cantidad de ${producto.nombre}`);
        cantidad.dataset.productId = producto.id;
        cantidadCelda.append(cantidad);

        const total = document.createElement("td");
        total.textContent = `$${formatoPrecio(totalProducto)}`;

        const acciones = document.createElement("td");
        const eliminar = document.createElement("button");
        eliminar.type = "button";
        eliminar.className = "btn btn-outline-danger btn-sm";
        eliminar.textContent = "Quitar";
        eliminar.dataset.removeProduct = producto.id;
        acciones.append(eliminar);

        fila.append(nombre, precio, cantidadCelda, total, acciones);
        cuerpo.append(fila);
    });

    totalElemento.textContent = formatoPrecio(totalCentavos);
    const botonCompra = document.getElementById("checkout-button");
    if (botonCompra) {
        botonCompra.disabled = carrito.length === 0;
    }
}

document.addEventListener("click", (evento) => {
    const objetivo = evento.target;
    if (!(objetivo instanceof Element)) {
        return;
    }

    const botonAgregar = objetivo.closest("[data-add-to-cart]");
    if (botonAgregar) {
        const { productId, productName, productPrice } = botonAgregar.dataset;
        const precio = Number(productPrice);
        if (!productId || !productName || !Number.isFinite(precio) || precio < 0) {
            mostrarMensaje("No se pudo agregar el producto: sus datos no son válidos.");
            return;
        }

        try {
            carrito = cargarCarrito();
            const existente = carrito.find((producto) => producto.id === productId);
            if (existente) {
                existente.cantidad += 1;
            } else {
                carrito.push({
                    id: productId,
                    nombre: productName,
                    precio,
                    cantidad: 1
                });
            }
            guardarCarrito();
            window.location.href = "carrito.html";
        } catch (error) {
            console.error("No se pudo guardar el carrito.", error);
            window.alert("No se pudo guardar el producto en este navegador.");
        }
        return;
    }

    const botonEliminar = objetivo.closest("[data-remove-product]");
    if (botonEliminar) {
        carrito = carrito.filter((producto) => producto.id !== botonEliminar.dataset.removeProduct);
        try {
            guardarCarrito();
            renderizarCarrito();
            mostrarMensaje("");
        } catch (error) {
            console.error("No se pudo actualizar el carrito.", error);
            mostrarMensaje("No se pudo actualizar el carrito guardado.");
        }
    }
});

document.addEventListener("change", (evento) => {
    const objetivo = evento.target;
    if (!(objetivo instanceof HTMLInputElement) || !objetivo.matches("[data-product-id]")) {
        return;
    }

    const cantidad = Number(objetivo.value);
    if (!Number.isSafeInteger(cantidad) || cantidad < 1) {
        mostrarMensaje("La cantidad debe ser un número entero mayor que cero.");
        renderizarCarrito();
        return;
    }

    const producto = carrito.find((item) => item.id === objetivo.dataset.productId);
    if (!producto) {
        mostrarMensaje("No se encontró el producto en el carrito.");
        renderizarCarrito();
        return;
    }

    producto.cantidad = cantidad;
    try {
        guardarCarrito();
        renderizarCarrito();
        mostrarMensaje("");
    } catch (error) {
        console.error("No se pudo guardar la cantidad del producto.", error);
        mostrarMensaje("No se pudo guardar la cantidad en este navegador.");
    }
});

const formularioCompra = document.getElementById("checkout-form");
if (formularioCompra) {
    formularioCompra.addEventListener("submit", (evento) => {
        evento.preventDefault();
        if (carrito.length === 0) {
            mostrarMensaje("Agrega al menos un producto antes de continuar.");
            return;
        }

        const datosFormulario = new FormData(formularioCompra);
        const nombre = String(datosFormulario.get("nombre") || "").trim();
        const correo = String(datosFormulario.get("correo") || "").trim();
        const totalCentavos = carrito.reduce(
            (total, producto) => total + Math.round(producto.precio * 100) * producto.cantidad,
            0
        );
        const productosCompra = carrito.map((producto) => ({ ...producto }));

        try {
            const comprasGuardadas = localStorage.getItem(CLAVE_COMPRAS);
            const compras = comprasGuardadas === null ? [] : JSON.parse(comprasGuardadas);
            if (!Array.isArray(compras)) {
                throw new Error("El historial de compras guardado no es válido.");
            }

            compras.push({
                cliente: { nombre, correo },
                productos: productosCompra,
                total: formatoPrecio(totalCentavos),
                fecha: new Date().toISOString()
            });
            localStorage.setItem(CLAVE_COMPRAS, JSON.stringify(compras));
            carrito = [];
            guardarCarrito();
            formularioCompra.reset();
            renderizarCarrito();
            prepararCorreoCompra(correo, nombre, productosCompra, totalCentavos);
        } catch (error) {
            console.error("No se pudo guardar la compra.", error);
            mostrarMensaje("No se pudo guardar la compra en este navegador. Inténtalo de nuevo.");
        }
    });
}

try {
    carrito = cargarCarrito();
    renderizarCarrito();
} catch (error) {
    console.error("No se pudo cargar el carrito.", error);
    mostrarMensaje("No se pudo leer el carrito guardado. Revisa el almacenamiento del navegador.");
    const botonCompra = document.getElementById("checkout-button");
    if (botonCompra) {
        botonCompra.disabled = true;
    }
}
