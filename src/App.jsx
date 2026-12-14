import { useEffect, useState } from 'react';
import './App.css';
import { EJES, EJERCICIOS } from './data/ejercicios.js';
import { combinarEjercicios, pedirEjercicios } from './lib/api.js';
import Inicio from './components/Inicio.jsx';
import Practica from './components/Practica.jsx';
import SelectorPerfiles from './components/SelectorPerfiles.jsx';
import Resumen from './components/Resumen.jsx';

const CLAVE_PROGRESO = 'oh-simce-progreso';
const CLAVE_PERFILES = 'oh-simce-perfiles';
const PREGUNTAS_MIXTA = 6;

function esPerfilValido(perfil) {
  return perfil
    && typeof perfil.id === 'string'
    && typeof perfil.nombre === 'string'
    && ['estudiante', 'docente'].includes(perfil.rol);
}

function leerEstadoPerfiles() {
  try {
    const guardado = localStorage.getItem(CLAVE_PERFILES);
    if (!guardado) return { perfiles: [], perfilActivoId: null, error: '' };

    const datos = JSON.parse(guardado);
    const perfiles = Array.isArray(datos.perfiles) ? datos.perfiles.filter(esPerfilValido) : [];
    const perfilActivoId = perfiles.some((perfil) => perfil.id === datos.perfilActivoId)
      ? datos.perfilActivoId
      : null;
    return { perfiles, perfilActivoId, error: '' };
  } catch (error) {
    console.warn('No se pudieron leer los perfiles guardados.', error);
    return {
      perfiles: [],
      perfilActivoId: null,
      error: 'No se pudieron leer los perfiles guardados. Puedes crear uno nuevo en este navegador.',
    };
  }
}

function leerProgreso() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_PROGRESO)) ?? {};
  } catch {
    return {};
  }
}

function guardarProgreso(progreso) {
  try {
    localStorage.setItem(CLAVE_PROGRESO, JSON.stringify(progreso));
  } catch {
    // Sin almacenamiento (modo privado): el progreso dura solo esta visita.
  }
}

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function crearSesion(ejeId, ejercicios) {
  if (ejeId) {
    const eje = EJES.find((e) => e.id === ejeId);
    return {
      ejeId,
      titulo: eje.nombre,
      ejercicios: ejercicios.filter((e) => e.eje === ejeId),
      clave: Date.now(),
    };
  }
  return {
    ejeId: null,
    titulo: 'Práctica mixta',
    ejercicios: mezclar(ejercicios).slice(0, PREGUNTAS_MIXTA),
    clave: Date.now(),
  };
}

function App() {
  const [pantalla, setPantalla] = useState('perfiles');
  const [estadoPerfiles, setEstadoPerfiles] = useState(leerEstadoPerfiles);
  const [sesion, setSesion] = useState(null);
  const [resultados, setResultados] = useState([]);
  const [dominados, setDominados] = useState(leerProgreso);
  // Parte con las preguntas del frontend; si el backend responde, se combinan con las suyas.
  const [ejercicios, setEjercicios] = useState(EJERCICIOS);
  const perfilActivo = estadoPerfiles.perfiles.find(
    (perfil) => perfil.id === estadoPerfiles.perfilActivoId,
  );

  useEffect(() => {
    pedirEjercicios()
      .then((remotos) => {
        if (remotos.length > 0) {
          setEjercicios(combinarEjercicios(EJERCICIOS, remotos, EJES.map((e) => e.id)));
        }
      })
      .catch((error) => {
        console.info('Backend no disponible: se usan las preguntas del frontend.', error.message);
      });
  }, []);

  function empezar(ejeId) {
    setSesion(crearSesion(ejeId, ejercicios));
    setPantalla('practica');
    window.scrollTo({ top: 0 });
  }

  function guardarEstadoPerfiles(perfiles, perfilActivoId) {
    const nuevoEstado = { perfiles, perfilActivoId, error: '' };
    try {
      localStorage.setItem(CLAVE_PERFILES, JSON.stringify({ perfiles, perfilActivoId }));
    } catch (error) {
      console.warn('No se pudieron guardar los perfiles en este navegador.', error);
      nuevoEstado.error = 'No se pudieron guardar los cambios en este navegador. Los perfiles solo durarán esta visita.';
    }
    setEstadoPerfiles(nuevoEstado);
  }

  function seleccionarPerfil(perfil) {
    guardarEstadoPerfiles(estadoPerfiles.perfiles, perfil.id);
    setPantalla(perfil.rol === 'docente' ? 'docente' : 'inicio');
  }

  function crearPerfil({ nombre, rol }) {
    const perfil = {
      id: `perfil-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      nombre,
      rol,
    };
    guardarEstadoPerfiles([...estadoPerfiles.perfiles, perfil], perfil.id);
    setPantalla(rol === 'docente' ? 'docente' : 'inicio');
  }

  function terminar(nuevos) {
    const progreso = { ...dominados };
    nuevos.forEach((r) => {
      if (r.primerIntento) progreso[r.id] = true;
    });
    setDominados(progreso);
    guardarProgreso(progreso);
    setResultados(nuevos);
    setPantalla('resumen');
    window.scrollTo({ top: 0 });
  }

  if (pantalla === 'practica') {
    return <Practica sesion={sesion} onTerminar={terminar} onSalir={() => setPantalla('inicio')} />;
  }

  if (pantalla === 'resumen') {
    return (
      <Resumen
        sesion={sesion}
        resultados={resultados}
        onRepetir={() => empezar(sesion.ejeId)}
        onInicio={() => setPantalla('inicio')}
      />
    );
  }

  if (pantalla === 'perfiles') {
    return (
      <SelectorPerfiles
        perfiles={estadoPerfiles.perfiles}
        perfilActivoId={estadoPerfiles.perfilActivoId}
        errorAlmacenamiento={estadoPerfiles.error}
        onSeleccionar={seleccionarPerfil}
        onCrear={crearPerfil}
      />
    );
  }

  if (pantalla === 'docente') {
    return (
      <main className="pagina perfil-docente">
        <p className="marca">OH Simce <span>Matemática 4° básico</span></p>
        {estadoPerfiles.error && (
          <p className="aviso-almacenamiento" role="alert">{estadoPerfiles.error}</p>
        )}
        <section className="perfil-docente__panel">
          <p className="perfil-etiqueta">Perfil docente de demostración</p>
          <h1>Hola, {perfilActivo?.nombre}</h1>
          <p>
            La vista para revisar el progreso de estudiantes se agregará en un siguiente hito.
            Los perfiles de esta demostración se guardan solo en este navegador.
          </p>
          <button
            type="button"
            className="boton boton--principal"
            onClick={() => setPantalla('perfiles')}
          >
            Cambiar perfil
          </button>
        </section>
      </main>
    );
  }

  return (
    <Inicio
      perfil={perfilActivo}
      errorAlmacenamiento={estadoPerfiles.error}
      dominados={dominados}
      ejercicios={ejercicios}
      onElegirEje={empezar}
      onPracticaMixta={() => empezar(null)}
      onCambiarPerfil={() => setPantalla('perfiles')}
    />
  );
}

export default App;
