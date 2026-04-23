
// historial guarda todos los pasos: [{pagina, id}]
// así "Volver" siempre regresa al paso anterior correcto
let historial = [];

// cambia la sesion visible de los campos
function irA(nombre) {
    // Oculta TODAS las secciones quitándoles la clase "visible"
    document.querySelectorAll('.pagina').forEach(p => p.classList.remove('visible'));

    // quita el estilo del todos los botones de la barra de arriba
    document.querySelectorAll('#topbar nav button').forEach(b => b.classList.remove('activo'));

    // muestra la seccion que solo queremos
    document.getElementById('pag-' + nombre).classList.add('visible');

    // marca el botono que estas en la barra de arriba
    let tab = document.getElementById('tab-' + nombre);
    if (tab) tab.classList.add('activo');

    // Sube la pantalla al inicio
    window.scrollTo(0, 0);

    // carga del catalogo
    if (nombre === 'catalogo' && listaTodos.length === 0) cargarListaCompleta();

    // equipo de ti
    if (nombre === 'equipo') renderEquipo();
}

// boton volver
function historialAtras() {
    // Quita la página actual del historial
    historial.pop();

    let anterior = historial[historial.length - 1];

    if (!anterior) {
        // Si no hay historial, va al catálogo
        irA('catalogo');
        return;
    }

    if (anterior.pagina === 'pokemon') {
        // Si el anterior era un pokémon, lo carga de nuevo sin agregar al historial
        cargarDetallePokemon(anterior.id);
        document.querySelectorAll('.pagina').forEach(p => p.classList.remove('visible'));
        document.getElementById('pag-pokemon').classList.add('visible');
        window.scrollTo(0, 0);
    } else {
        irA(anterior.pagina);
    }
}

// Abre la tarjeta de detalle de un pokémon
function abrirDetalle(id, desde) {
    // Si venimos de fuera de pokemon, guarda esa página primero
    if (desde && desde !== 'pokemon') {
        // Limpia el historial hasta ese punto y agrega la página de origen
        historial = historial.filter(h => h.pagina !== 'pokemon');
        if (historial.length === 0 || historial[historial.length - 1].pagina !== desde) {
            historial.push({ pagina: desde, id: null });
        }
    }
    // Agrega este pokémon al historial
    historial.push({ pagina: 'pokemon', id: id });

    cargarDetallePokemon(id);
    irA('pokemon');
}

// actualiza si tienes sesion o no
function actualizarTopbar() {
    let usuario = localStorage.getItem("pokeusuario"); // lee del almacenamiento 
    let btnLogin = document.getElementById("tab-login");

    if (usuario) {
        // si tienes inicio de sesion te muestra tu equipo y tu user
        btnLogin.textContent = "Mi Equipo (" + usuario + ")";
        btnLogin.onclick = () => irA('equipo');
    } else {
        // logiar entrar
        btnLogin.textContent = "Entrar";
        btnLogin.onclick = () => irA('login');
    }
}


// busqueda de pokemon o numero

async function buscarPokemon() {
    let q = document.getElementById("inputBuscar").value.trim().toLowerCase();
    if (!q) return; // si el campo esta vacío no hace nada

    // Muestra mensaje de buscando
    document.getElementById("resultadoBuscar").innerHTML = `<div class="loading">Buscando...</div>`;

    try {
        // llama al pokemon con numero o con nombre
        let res = await fetch("https://pokeapi.co/api/v2/pokemon/" + q);

        if (!res.ok) {
            // Si la API responde error 
            document.getElementById("resultadoBuscar").innerHTML = `<div class="error">No se encontró "${q}".</div>`;
            return;
        }

        let data = await res.json(); // convierte la respuesta a objeto JavaScript
        document.getElementById("resultadoBuscar").innerHTML = "";
        abrirDetalle(data.id, 'buscar'); // va directo a el pokemon

    } catch(e) {
        // si hay error de conexión sin internet
        document.getElementById("resultadoBuscar").innerHTML = `<div class="error">Error de conexión.</div>`;
    }
}

// También permite buscar presionando Enter en el teclado
document.getElementById("inputBuscar").addEventListener("keydown", e => {
    if (e.key === "Enter") buscarPokemon();
});




// Lista de todos los tipos de Pokémon
const TIPOS = ["normal","fire","water","electric","grass","ice","fighting","poison",
               "ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];

// Rango de id 
const GENERACIONES = {
    "Gen 1": [1,151],   "Gen 2": [152,251],  "Gen 3": [252,386],
    "Gen 4": [387,493], "Gen 5": [494,649],  "Gen 6": [650,721],
    "Gen 7": [722,809], "Gen 8": [810,905],  "Gen 9": [906,1025]
};

const POR_PAGINA = 25;      // pokemon se muestra por pagina
let listaTodos = [];        // lista de todos los pokemones solo nombre y id
let listaFiltrada = [];     // lista despues de hacer los estilos
let paginaActual = 1;       // en que pagina andamos
let tipoSeleccionado = "";  // tipo de pokemon
let genSeleccionada = "";   // generacion activa de todos
let idsTipo = null;         // tipo id 

// crea los botones
function renderBotonesTipos() {
    let cont = document.getElementById("botonestipos");
    cont.innerHTML = ""; // limpia los botones anteriores

    // Primero el boton todos
    let btnTodos = document.createElement("button");
    btnTodos.className = "btn-tipo todos seleccionado"; // empieza seleccionado
    btnTodos.textContent = "Todos";
    btnTodos.id = "tipo-todos";
    btnTodos.onclick = () => seleccionarTipo(""); // al hacer click quita el filtro
    cont.appendChild(btnTodos);

    // Luego un boton de cada tipo
    TIPOS.forEach(tipo => {
        let btn = document.createElement("button");
        btn.className = "btn-tipo " + tipo; // la clase define el color 
        btn.textContent = tipo;
        btn.id = "tipo-" + tipo;
        btn.onclick = () => seleccionarTipo(tipo);
        cont.appendChild(btn);
    });
}

// Cuando hace click en un tipo
async function seleccionarTipo(tipo) {
    tipoSeleccionado = tipo;
    paginaActual = 1; // regresa a la primera página

    // quita el estilo seleccionado
    document.querySelectorAll(".btn-tipo").forEach(b => b.classList.remove("seleccionado"));

    // marca como seleccionado el boton que  picaste
    let activo = tipo ? document.getElementById("tipo-" + tipo) : document.getElementById("tipo-todos");
    if (activo) activo.classList.add("seleccionado");

    if (tipo) {
        // muestra cargado demientrasque encuentra en la appi
        document.getElementById("gridCatalogo").innerHTML = `<div class="loading" style="grid-column:1/-1">Filtrando...</div>`;

        // api da todo 
        let res = await fetch("https://pokeapi.co/api/v2/type/" + tipo);
        let data = await res.json();

        // Guardamos sus IDs en un Set
        idsTipo = new Set(data.pokemon.map(p => {
            let pts = p.pokemon.url.split("/");
            return parseInt(pts[pts.length - 2]); // el ID esta en la URL
        }));
    } else {
        idsTipo = null; // sin filtro de tipo
    }

    aplicarFiltros();
}

// crea los botones de generaciones 
function renderBotonesGen() {
    let cont = document.getElementById("botonesgeneraciones");
    cont.innerHTML = "";

    // primero el boton Todas
    let btnTodas = document.createElement("button");
    btnTodas.className = "btn-gen seleccionado";
    btnTodas.textContent = "Todas";
    btnTodas.id = "gen-todas";
    btnTodas.onclick = () => seleccionarGen("");
    cont.appendChild(btnTodas);

    //boton por cada generacion
    Object.keys(GENERACIONES).forEach(gen => {
        let btn = document.createElement("button");
        btn.className = "btn-gen";
        btn.textContent = gen;
        btn.id = "gen-" + gen;
        btn.onclick = () => seleccionarGen(gen);
        cont.appendChild(btn);
    });
}

// cuando haces clic en una generación
function seleccionarGen(gen) {
    genSeleccionada = gen;
    paginaActual = 1;

    // actualiza cual boton esta seleccionado
    document.querySelectorAll(".btn-gen").forEach(b => b.classList.remove("seleccionado"));
    let activo = gen ? document.getElementById("gen-" + gen) : document.getElementById("gen-todas");
    if (activo) activo.classList.add("seleccionado");

    aplicarFiltros();
}

// Carga la list de nombres e IDs de la API
async function cargarListaCompleta() {
    document.getElementById("gridCatalogo").innerHTML = `<div class="loading" style="grid-column:1/-1">Cargando lista...</div>`;
    renderBotonesTipos();
    renderBotonesGen();

    try {
        // pide los primeros 1025 pokemones
        let res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=1025&offset=0");
        let data = await res.json();

        // guarda nombre e ID de cada uno el ID está en su URL
        listaTodos = data.results.map(p => {
            let pts = p.url.split("/");
            return { nombre: p.name, id: parseInt(pts[pts.length - 2]) };
        });

        aplicarFiltros(); // muestra la primera pagina
    } catch(e) {
        document.getElementById("gridCatalogo").innerHTML = `<div class="error" style="grid-column:1/-1">Error cargando la lista.</div>`;
    }
}

// Filtra listaTodos 
function aplicarFiltros() {
    listaFiltrada = listaTodos.filter(p => {
        // verifica si el pokemon está en el rango de la generación seleccionada
        let okGen = true;
        if (genSeleccionada) {
            let [min, max] = GENERACIONES[genSeleccionada];
            okGen = p.id >= min && p.id <= max;
        }

        // verifica si el pokemon si es de su tipo
        let okTipo = idsTipo ? idsTipo.has(p.id) : true;

        return okGen && okTipo; // solo pasa si cumple ambos filtros
    });

    mostrarPagina();
}

// carga y muestra los pokemones actuales
async function mostrarPagina() {
    let grid = document.getElementById("gridCatalogo");
    grid.innerHTML = `<div class="loading" style="grid-column:1/-1">Cargando...</div>`;

    // calcula cuales pokemones estan es esta
    let totalPags = Math.ceil(listaFiltrada.length / POR_PAGINA);
    let inicio = (paginaActual - 1) * POR_PAGINA;
    let pagina = listaFiltrada.slice(inicio, inicio + POR_PAGINA);

    // // pide los detalles de los 25 Pokemon de esta pagina
    let pokemones = await Promise.all(
        pagina.map(p => fetch("https://pokeapi.co/api/v2/pokemon/" + p.id).then(r => r.json()))
    );

    grid.innerHTML = "";

    if (pokemones.length === 0) {
        grid.innerHTML = `<div style="text-align:center;padding:30px;color:#aaa;grid-column:1/-1">Sin resultados.</div>`;
    }

    // crea y agrega tarjeta por pokemon
    pokemones.forEach(p => {
        // Crea los tipos de tipos 
        let tipos = p.types.map(t => `<span class="tag-tipo ${t.type.name}">${t.type.name}</span>`).join("");

        let card = document.createElement("button");
        card.className = "tarjeta";
        card.onclick = () => abrirDetalle(p.id, 'catalogo'); // al hacer click abre el detalle

        // padStart(3,'0') convierte "25" en "025" para mostrar #025
        //loading="lazy se usa para que se descargue la imagen cuando estes en esa imagen
        card.innerHTML = `
            <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png"
                 alt="${p.name}" loading="lazy">
            <div class="num">#${String(p.id).padStart(3,'0')}</div>
            <div class="nom">${p.name}</div>
            <div style="margin-top:4px">${tipos}</div>
            
        `;
        grid.appendChild(card);
    });

    renderPaginacion(totalPags);
    window.scrollTo(0, 200); // baja para que se vean las tarjetas
}

// dibuja los botones de lo de la pagina esa madre<<, <, Pág. X / Y, >, >>
function renderPaginacion(total) {
    let pag = document.getElementById("paginacion");
    pag.innerHTML = "";
    if (total <= 1) return; // si solo hay una pagina no muestra

    // auxilia  para crear botones
    let mk = (txt, accion, deshabilitado) => {
        let b = document.createElement("button");
        b.textContent = txt;
        b.disabled = deshabilitado; //boton se ve pero no funciona
        b.onclick = accion;
        return b;
    };

    pag.appendChild(mk("<<", () => { paginaActual = 1;      mostrarPagina(); }, paginaActual === 1));
    pag.appendChild(mk("<",  () => { paginaActual--;        mostrarPagina(); }, paginaActual === 1));

    let info = document.createElement("span");
    info.textContent = `Pág. ${paginaActual} / ${total}`;
    pag.appendChild(info);

    pag.appendChild(mk(">",  () => { paginaActual++;        mostrarPagina(); }, paginaActual === total));
    pag.appendChild(mk(">>", () => { paginaActual = total;  mostrarPagina(); }, paginaActual === total));
}


// detalles del pokemon
// Muestra toda la info de stast


// traduce la madre a español 
const STATS_ES = {
    hp: "HP", attack: "Ataque", defense: "Defensa",
    "special-attack": "Atq.Esp", "special-defense": "Def.Esp", speed: "Velocidad"
};

// pide los datos a la appi
async function cargarDetallePokemon(id) {
    document.getElementById("contenidoPokemon").innerHTML = `<div class="loading">Cargando...</div>`;

    try {
        // pide ambas cosas al mismo tiempo con Promise.all
        //Promise.all sirve para hacer varias peticiones a la vez a la appi
        let [resPoke, resEsp] = await Promise.all([
            fetch("https://pokeapi.co/api/v2/pokemon/" + id),         // datos generales
            fetch("https://pokeapi.co/api/v2/pokemon-species/" + id)  // especie (para evoluciones)
        ]);

        let poke = await resPoke.json();
        let esp  = await resEsp.json();

        renderDetalle(poke); // construye el HTML del detalle

        // si tiene cadena de evolucion la carga tarda de a madres
        if (esp.evolution_chain) cargarEvoluciones(esp.evolution_chain.url);

    } catch(e) {
        document.getElementById("contenidoPokemon").innerHTML = `<div class="error">Error cargando el Pokémon.</div>`;
    }
}

// Construye y muestra todo el HTML del detalle del Pokémon
function renderDetalle(poke) {
    // Badges de tipos
    let tipos = poke.types.map(t => `<span class="tag-tipo ${t.type.name}">${t.type.name}</span>`).join(" ");

    // Badges de habilidades marca las ocultas
    let habs = poke.abilities.map(a =>
        `<span class="badge">${a.ability.name}${a.is_hidden ? " (oculta)" : ""}</span>`
    ).join("");

    // Solo movimientos que se aprenden subiendo de nivel maximo 12
    let movs = poke.moves
        .filter(m => m.version_group_details.some(v => v.move_learn_method.name === "level-up"))
        .slice(0, 12)
        .map(m => `<span class="badge">${m.move.name}</span>`).join("");

    // barras de estadisticas (HP ataque )
    let statsHTML = poke.stats.map(s => {
        let nom = STATS_ES[s.stat.name] || s.stat.name;
        // convierte el stat a porcentaje (el maximo posible es 255)
        let pct = Math.min(100, Math.round(s.base_stat / 255 * 100));
        return `<div class="stat">
            <span class="stat-nom">${nom}</span>
            <span class="stat-val">${s.base_stat}</span>
            <div class="barra"><div class="barra-fill" style="width:${pct}%"></div></div>
        </div>`;
    }).join("");

    let spriteN = poke.sprites.front_default || ""; // sprite normal
    let spriteS = poke.sprites.front_shiny  || ""; // sprite shiny (dorado)

    // el boton agrega el equipo solo sale cuando andas logiado
    let usuario = localStorage.getItem("pokeusuario");
    let btnEquipo = usuario
        ? `<button class="btn" onclick="agregarEquipo(${poke.id},'${poke.name}')"
               style="margin-top:10px;font-size:13px;padding:7px 15px">
               + Agregar a mi equipo
           </button>`
        : "";

    // contruye  todo el HTML y lo pone en la pagina
    document.getElementById("contenidoPokemon").innerHTML = `
        <div class="detalle">
            <div class="det-header">
                <div class="sprites">
                    ${spriteN ? `<div><img src="${spriteN}" alt="${poke.name}"><small>Normal</small></div>` : ""}
                    ${spriteS ? `<div><img src="${spriteS}" alt="shiny"><small>✨ Shiny</small></div>`  : ""}
                </div>
                <div class="det-info">
                    <div class="pokenum">#${String(poke.id).padStart(3,'0')}</div>
                    <h2>${poke.name}</h2>
                    <div style="margin:7px 0">${tipos}</div>
                    <div style="font-size:14px;color:#666">
                        Altura: ${poke.height/10} m &nbsp; Peso: ${poke.weight/10} kg
                    </div>
                    ${btnEquipo}
                </div>
            </div>
            <div class="secc"><h3>Estadísticas</h3>${statsHTML}</div>
            <div class="secc"><h3>Habilidades</h3><div class="badges">${habs}</div></div>
            <div class="secc"><h3>Movimientos de nivel</h3><div class="badges">${movs || "—"}</div></div>
            <!-- Las evoluciones se cargan aparte y se ponen aquí cuando llegan -->
            <div class="secc" id="secEvo">
                <h3>Evoluciones</h3>
                <div class="loading" style="padding:8px">Cargando...</div>
            </div>
        </div>
    `;
}

// convierte la cadena de evoluciones que es un arbol en una lista plana
// Ejemplo: Bulbasaur  Ivysaur  Venusaur
function aplanarCadena(nodo) {
    let lista = [nodo.species.name]; // agrega el pokemon actual
    // luego agre su evoluciones 
    (nodo.evolves_to || []).forEach(n => lista = lista.concat(aplanarCadena(n)));
    return lista;
}

// carga y muestra cadena de evolucion
async function cargarEvoluciones(url) {
    try {
        let res  = await fetch(url);
        let data = await res.json();

        // convierte el arbol de evoluciones en una lista de nombres
        let nombres = aplanarCadena(data.chain);

        // pide los datos de cada pokemon de la cadena para tener sus sprites
        let pokemones = await Promise.all(
            nombres.map(n => fetch("https://pokeapi.co/api/v2/pokemon/" + n).then(r => r.json()))
        );

        // contruye el HTML con imagen nombre y flecha entre cada uno
        let html = pokemones.map((p, i) => {
            let flecha = i > 0 ? `<span class="flecha">→</span>` : "";
            return `${flecha}
                <div class="evo" onclick="abrirDetalle(${p.id},'pokemon')">
                    <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png"
                         alt="${p.name}" loading="lazy">
                    <span>${p.name}</span>
                </div>`;
        }).join("");

        // cambia  el cargando.. con las evoluciones reales
        let sec = document.getElementById("secEvo");
        if (sec) sec.innerHTML = `<h3>Evoluciones</h3><div class="evos">${html}</div>`;

    } catch(e) {
        let sec = document.getElementById("secEvo");
        if (sec) sec.innerHTML = `<h3>Evoluciones</h3><span style="color:#aaa">Sin datos.</span>`;
    }
}



// LOGIN
// no hay base de datos reales cualquier nombre sirve para entrar

function iniciarSesion() {
    let nombre = document.getElementById("inputUsuario").value.trim();
    let err    = document.getElementById("errorLogin");

    // si no pones nada muestra el mensaje de error
    if (!nombre) {
        err.style.display = "block";
        return;
    }

    err.style.display = "none";

    // guarda el nombre en localStorage persiste aunque cierres el navegador
    localStorage.setItem("pokeusuario", nombre);

    actualizarTopbar(); // actualiza el boton  de arriba
    irA('equipo');      // va directo al equipo
}

//  pura mamada 
document.getElementById("inputPass").addEventListener("keydown", e => {
    if (e.key === "Enter") iniciarSesion();
});



// equipo
// guarda 6 pokemones
// agrega un pokemon  a tu equipo
function agregarEquipo(id, nombre) {
    // lee el equipo guardado o array vacio si no hay ninguno
    let equipo = JSON.parse(localStorage.getItem("pokeequipo") || "[]");

    if (equipo.length >= 6) {
        alert("Equipo lleno (máximo 6).");
        return;
    }

    // Evita duplicados
    if (equipo.find(p => p.id === id)) {
        alert(`${nombre} ya está en tu equipo.`);
        return;
    }

    equipo.push({ id, nombre });
    localStorage.setItem("pokeequipo", JSON.stringify(equipo)); // guarda el equipo actualizado
    alert(`¡${nombre} fue agregado a tu equipo!`);
}

// quita un pokemon del equipo por su posicion 
function quitarDeEquipo(idx) {
    let equipo = JSON.parse(localStorage.getItem("pokeequipo") || "[]");
    equipo.splice(idx, 1); // elimina 1 elemento en la posición idx
    localStorage.setItem("pokeequipo", JSON.stringify(equipo));
    renderEquipo(); // vuelve a dibujar los slots
}

// contruye y muestra los 6 slots del equipo
function renderEquipo() {
    let usuario = localStorage.getItem("pokeusuario");

    // Si no estas logiado pos logeate 
    if (!usuario) { irA('login'); return; }

    let equipo = JSON.parse(localStorage.getItem("pokeequipo") || "[]");
    let slotsHTML = "";

    // siempre muestra 6 slots los que tienen Pokemon y los vacios
    for (let i = 0; i < 6; i++) {
        if (equipo[i]) {
            let p = equipo[i];
            // slot para ver las cosas de nombre y eso en equipo(✕)
            slotsHTML += `
                <div class="slot">
                    <button class="slot-x" onclick="quitarDeEquipo(${i})">✕</button>
                    <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png"
                         alt="${p.nombre}">
                    <div class="snom" onclick="editarApodo(${i})" style="cursor:pointer" title="Click para renombrar">${p.apodo || p.nombre}</div>
                    <div style="font-size:11px;color:#cc0000;cursor:pointer;margin-top:3px"
                         onclick="abrirDetalle(${p.id},'equipo')">Ver info</div>
                </div>`;
        } else {
            // slot vacío: solo muestra + y Vacío
            slotsHTML += `<div class="slot vacio"><span style="font-size:28px">+</span><span>Vacío</span></div>`;
        }
    }

    document.getElementById("contenidoEquipo").innerHTML = `
        <p style="text-align:center;color:#666;margin-bottom:18px">
            Entrenador: <strong>${usuario}</strong> — ${equipo.length}/6
        </p>
        <div class="equipo-grid">${slotsHTML}</div>
        <div style="text-align:center;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <button class="btn" onclick="irA('catalogo')">Buscar Pokémon</button>
            <button class="btn btn-gris"
                onclick="if(confirm('¿Limpiar equipo?')){localStorage.setItem('pokeequipo','[]');renderEquipo()}">
                Limpiar
            </button>
            <button class="btn btn-gris"
                onclick="localStorage.removeItem('pokeusuario');actualizarTopbar();irA('buscar')">
                Cerrar sesión
            </button>
        </div>
    `;
}



//inicio - estas dos lineas se ejecutan al cargar la página

actualizarTopbar(); // revisa si hay usuario guardado y ajusta la barra de arriba
irA('buscar');      // muestra la sección de búsqueda por defecto

// cambia el nombre del pokemon en el equipo
function editarApodo(idx) {
    let equipo = JSON.parse(localStorage.getItem("pokeequipo") || "[]");
    let p = equipo[idx];

    let nuevoNombre = prompt("¿Qué nombre le pones?", p.apodo || p.nombre);

    if (nuevoNombre === null) return; // canceló
    if (nuevoNombre.trim() === "") { alert("El nombre no puede estar vacío."); return; }

    equipo[idx].apodo = nuevoNombre.trim();
    localStorage.setItem("pokeequipo", JSON.stringify(equipo));
    renderEquipo();
}
