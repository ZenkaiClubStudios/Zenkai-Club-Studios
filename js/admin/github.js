// Conexión con GitHub: lee los datos y publica los cambios en un solo commit
const REPO = { dueno: "ZenkaiClubStudios", nombre: "Zenkai-Club-Studios", rama: "main" };

class ErrorGitHub extends Error {
  constructor(estado, mensaje){ super(mensaje); this.estado = estado; }
}

function crearGitHub(llave){
  const base = "https://api.github.com/repos/" + REPO.dueno + "/" + REPO.nombre;

  async function pedir(metodo, ruta, cuerpo){
    const cabeceras = { Accept: "application/vnd.github+json", Authorization: "Bearer " + llave };
    if(cuerpo) cabeceras["Content-Type"] = "application/json";
    let r;
    try {
      r = await fetch(base + ruta, { method: metodo, headers: cabeceras, cache: "no-store", body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    } catch(e){
      throw new ErrorGitHub(0, "No pude conectar con GitHub. Revisa tu internet e inténtalo otra vez.");
    }
    if(r.ok) return r.json();
    let detalle = "";
    try { detalle = (await r.json()).message || ""; } catch(e){}
    const limite = r.status === 429 || (r.status === 403 && (r.headers.get("x-ratelimit-remaining") === "0" || /rate limit/i.test(detalle)));
    if(r.status === 401) throw new ErrorGitHub(401, "La llave no es válida o ya venció. Crea un enlace nuevo.");
    if(limite) throw new ErrorGitHub(429, "GitHub pidió una pausa (demasiadas peticiones). Espera unos minutos.");
    if(r.status === 403) throw new ErrorGitHub(403, "La llave no tiene permiso para escribir. En GitHub dale el permiso “Contents: Read and write” sobre " + REPO.nombre + ".");
    if(r.status === 404) throw new ErrorGitHub(404, "GitHub no encontró lo pedido. Revisa que la llave tenga acceso al repositorio " + REPO.nombre + " y permiso “Contents: Read and write”.");
    throw new ErrorGitHub(r.status, "GitHub respondió " + r.status + (detalle ? ": " + detalle : ""));
  }

  function deBase64(t){
    const bin = atob(t.replace(/\s/g, ""));
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  }

  return {
    repositorio: () => pedir("GET", ""),
    // Crea un objeto suelto que no cambia nada del sitio: solo comprueba el permiso de escritura
    probarEscritura: () => pedir("POST", "/git/blobs", { content: "zenkai", encoding: "utf-8" }),
    cabeza: async () => (await pedir("GET", "/git/ref/heads/" + REPO.rama)).object.sha,
    async leer(ruta, ref){
      const r = await pedir("GET", "/contents/" + ruta + "?ref=" + encodeURIComponent(ref));
      return { texto: deBase64(r.content), sha: r.sha };
    },
    // archivos: [{ruta, texto}] o [{ruta, base64}]
    async publicar(archivos, mensaje, padre){
      const arbolBase = (await pedir("GET", "/git/commits/" + padre)).tree.sha;
      const shas = {};
      const entradas = [];
      for(const a of archivos){
        const blob = await pedir("POST", "/git/blobs", a.base64 !== undefined ? { content: a.base64, encoding: "base64" } : { content: a.texto, encoding: "utf-8" });
        shas[a.ruta] = blob.sha;
        entradas.push({ path: a.ruta, mode: "100644", type: "blob", sha: blob.sha });
      }
      const arbol = await pedir("POST", "/git/trees", { base_tree: arbolBase, tree: entradas });
      const commit = await pedir("POST", "/git/commits", { message: mensaje, tree: arbol.sha, parents: [padre] });
      await pedir("PATCH", "/git/refs/heads/" + REPO.rama, { sha: commit.sha });   // sin "force": nunca pisa cambios ajenos
      return { commit: commit.sha, shas };
    }
  };
}
