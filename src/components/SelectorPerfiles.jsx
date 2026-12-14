import { useState } from 'react';

const ROLES = {
  estudiante: 'Estudiante',
  docente: 'Docente',
};

export default function SelectorPerfiles({
  perfiles,
  perfilActivoId,
  errorAlmacenamiento,
  onSeleccionar,
  onCrear,
}) {
  const [mostrarFormulario, setMostrarFormulario] = useState(perfiles.length === 0);
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState('estudiante');

  function enviarFormulario(event) {
    event.preventDefault();
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) return;
    onCrear({ nombre: nombreLimpio, rol });
  }

  return (
    <main className="pagina selector-perfiles">
      <header className="selector-perfiles__encabezado">
        <p className="marca">OH Simce <span>Matemática 4° básico</span></p>
        <h1>¿Quién va a usar OH Simce?</h1>
        <p>Elige un perfil o crea uno para empezar.</p>
      </header>

      {errorAlmacenamiento && (
        <p className="aviso-almacenamiento" role="alert">{errorAlmacenamiento}</p>
      )}

      {perfiles.length > 0 && (
        <section className="selector-perfiles__lista" aria-labelledby="perfiles-guardados">
          <h2 id="perfiles-guardados">Perfiles de este navegador</h2>
          <ul>
            {perfiles.map((perfil) => (
              <li key={perfil.id}>
                <button
                  type="button"
                  className="perfil-opcion"
                  onClick={() => onSeleccionar(perfil)}
                >
                  <span className="perfil-opcion__nombre">{perfil.nombre}</span>
                  <span className="perfil-opcion__rol">{ROLES[perfil.rol]}</span>
                  <span className="perfil-opcion__accion">
                    {perfil.id === perfilActivoId ? 'Continuar' : 'Usar este perfil'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {mostrarFormulario ? (
        <form className="perfil-formulario" onSubmit={enviarFormulario}>
          <h2>{perfiles.length ? 'Crear otro perfil' : 'Crear un perfil'}</h2>
          <label htmlFor="perfil-nombre">Nombre</label>
          <input
            id="perfil-nombre"
            name="nombre"
            type="text"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            maxLength={60}
            autoComplete="off"
            required
          />
          <label htmlFor="perfil-rol">Tipo de perfil</label>
          <select
            id="perfil-rol"
            name="rol"
            value={rol}
            onChange={(event) => setRol(event.target.value)}
          >
            <option value="estudiante">Estudiante</option>
            <option value="docente">Docente</option>
          </select>
          <button type="submit" className="boton boton--principal">Crear y continuar</button>
        </form>
      ) : (
        <button
          type="button"
          className="boton boton--suave"
          onClick={() => setMostrarFormulario(true)}
        >
          Crear otro perfil
        </button>
      )}

      <p className="selector-perfiles__nota">
        Perfiles de demostración guardados localmente en este navegador; no son cuentas seguras.
      </p>
    </main>
  );
}
