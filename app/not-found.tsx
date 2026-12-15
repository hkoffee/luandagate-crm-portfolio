import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-xl font-semibold mb-2">Página não encontrada</h2>
      <p className="text-sm text-gray-500 mb-4">
        O endereço acedido não existe ou foi movido.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-md bg-black text-white text-sm font-medium"
      >
        Voltar ao início
      </Link>
    </div>
  );
}