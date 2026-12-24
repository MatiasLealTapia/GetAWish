import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Printer } from "lucide-react";
import { demo } from "./data";
const url = "https://getawish.vercel.app/";
export function GiftQR({ pin, change }: { pin: string; change: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, show] = useState(!!pin);
  function download() {
    if (!canvas.current) return;
    const link = document.createElement("a");
    link.href = canvas.current.toDataURL("image/png");
    link.download = "GetAWish-QR.png";
    document.body.append(link);
    link.click();
    link.remove();
  }
  return (
    <>
      <h2>QR del regalo</h2>
      <QRCodeCanvas
        ref={canvas}
        title="QR de GetAWish"
        value={url}
        size={1200}
        level="H"
        marginSize={4}
        style={{
          width: "min(100%, 230px)",
          height: "auto",
          margin: "16px auto",
          display: "block",
        }}
      />
      <p className="text-center">getawish.vercel.app</p>
      <section className="print:hidden">
        <button className="primary" onClick={download}>
          <Download size={18} />
          Descargar PNG
        </button>
        <button className="pill mx-auto my-3" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir QR
        </button>
        {!demo && (
          <div className="text-center rounded-2xl bg-rose-50 p-4">
            {pin ? (
              <>
                <small>Último PIN guardado en esta pestaña</small>
                <div className="text-3xl tracking-[.22em] my-2 font-mono">
                  {shown ? pin : "••••••"}
                </div>
                <button className="underline" onClick={() => show(!shown)}>
                  {shown ? "Ocultar PIN" : "Mostrar PIN"}
                </button>
                <p className="mt-2">
                  Al recargar o salir se ocultará de forma permanente.
                </p>
              </>
            ) : (
              <p>
                El PIN anterior no se puede consultar. Si lo olvidaste, guarda
                uno nuevo para verlo aquí.
              </p>
            )}
            <button className="pill mx-auto mt-3" onClick={change}>
              Cambiar PIN
            </button>
          </div>
        )}
        <p className="mt-3 text-center">
          La imagen contiene solo el enlace. Comparte el PIN por separado.
        </p>
      </section>
    </>
  );
}
