import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import { formatPrice } from "../../utils/formatPrice";
import { WHATSAPP_PHONE } from "../../utils/constants";
import { useProducts } from "../../hooks/useProducts";
import {
  FaWhatsapp,
  FaArrowLeft,
  FaShieldAlt,
  FaTruck,
  FaPlay,
  FaShoppingCart,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import Navbar from "../../components/layout/Navbar";
import ProductCard from "../../components/products/ProductCard";
import { useCart } from "../../context/CartContext";

// --- HELPER ROBUSTO PARA YOUTUBE ---
const getYouTubeId = (url) => {
  if (!url) return null;
  // Soporta: youtube.com, youtu.be, shorts, embed, m.youtube
  const regExp =
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/|watch\?.+&v=))([\w-]{11})(?:.+)?$/;
  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
};

// --- HELPER PARA TIKTOK ---
const getTikTokId = (url) => {
  if (!url) return null;
  // Busca el patrón /video/NUMEROS
  const regExp = /\/video\/(\d+)/;
  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart(); // 👈 Hook del carrito

  // Reutilizamos el mismo catálogo cacheado que usa el Home: si el usuario
  // llegó haciendo clic en una tarjeta, el producto ya está en memoria y esta
  // pantalla se pinta al instante, sin ir de nuevo a la API.
  const {
    products,
    loading: productsLoading,
    error: productsError,
  } = useProducts(false);
  const product = products.find((p) => p._id === id) || null;

  const relatedProducts = product
    ? products
        .filter((item) => item._id !== product._id)
        .sort((a, b) => {
          const aSameCategory =
            a.category?._id === product.category?._id ? 1 : 0;
          const bSameCategory =
            b.category?._id === product.category?._id ? 1 : 0;
          if (aSameCategory !== bSameCategory)
            return bSameCategory - aSameCategory;
          if (Boolean(a.isFeatured) !== Boolean(b.isFeatured))
            return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
          return 0;
        })
        .slice(0, 4)
    : [];

  // Estados de la Galería
  const [mediaList, setMediaList] = useState([]);
  const [activeMedia, setActiveMedia] = useState(null);
  const relatedCarouselRef = useRef(null);

  const scrollRelatedProducts = (direction) => {
    if (!relatedCarouselRef.current) return;
    const distance = relatedCarouselRef.current.clientWidth * 0.85;
    relatedCarouselRef.current.scrollBy({
      left: distance * direction,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (!product) return;
    window.scrollTo({ top: 0, behavior: "smooth" });

    // --- CONSTRUIR GALERÍA MIXTA ---
    const media = [];

    // 1. Fotos
    if (product.images && product.images.length > 0) {
      product.images.forEach((img) => {
        media.push({
          type: "image",
          url: img.url,
          id: img._id || img.url,
        });
      });
    }

    // 2. Agregar Video (YouTube o TikTok)
    if (product.videoUrl) {
      const ytId = getYouTubeId(product.videoUrl);
      const tkId = getTikTokId(product.videoUrl);

      if (ytId) {
        // CASO YOUTUBE
        media.push({
          type: "video_youtube", // Cambiamos nombre para diferenciar
          url: `https://www.youtube.com/embed/${ytId}`,
          thumbnail: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
          id: "video-item",
        });
      } else if (tkId) {
        // CASO TIKTOK
        media.push({
          type: "video_tiktok",
          // URL oficial de embed de TikTok
          url: `https://www.tiktok.com/embed/v2/${tkId}`,
          // Usamos un logo de TikTok estático porque ellos no dan la foto gratis por URL
          thumbnail:
            "https://upload.wikimedia.org/wikipedia/en/a/a9/TikTok_logo.svg",
          id: "video-item",
        });
      }
    }

    setMediaList(media);
    setActiveMedia(media.length > 0 ? media[0] : null);
    // Reconstruimos la galería solo cuando cambia de producto, no en cada
    // revalidación silenciosa del catálogo en segundo plano.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  // Volver a donde estaba el usuario (con sus filtros y scroll intactos) en
  // vez de mandarlo siempre a "/" limpio. Si llegó por un link directo (sin
  // historial dentro del sitio), lo mandamos al catálogo.
  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const handleWhatsAppBuy = () => {
    if (!product) return;
    const message = `Hola Casa Bahia, consulta por: *${product.name}* (SKU: ${product.sku}).`;
    window.open(
      `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  if (productsLoading && !product)
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  if (!product)
    return (
      <div className="text-center p-20 text-red-600 font-bold">
        {productsError || "Producto no encontrado"}
      </div>
    );

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <button
          onClick={handleBack}
          className="inline-flex items-center text-gray-500 hover:text-indigo-600 mb-6 font-medium text-sm transition-colors"
        >
          <FaArrowLeft className="mr-2" /> Volver al catálogo
        </button>

        <Motion.div
          key={product._id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            {/* ========================================================= */}
            {/* 🖼️ IZQUIERDA: GALERÍA MULTIMEDIA                         */}
            {/* ========================================================= */}
            <div className="lg:col-span-7 p-6 md:p-10 bg-white flex flex-col gap-6">
              {/* Visor Grande */}
              {/* 1. VISOR PRINCIPAL GRANDE */}
              <div className="relative w-full aspect-square md:aspect-[4/3] bg-black rounded-2xl overflow-hidden shadow-sm flex items-center justify-center">
                {!activeMedia ? (
                  <img
                    src="https://via.placeholder.com/600?text=Sin+Imagen"
                    alt="Placeholder"
                    className="w-full h-full object-cover opacity-50"
                  />
                ) : activeMedia.type === "image" ? (
                  // FOTO
                  <img
                    src={activeMedia.url}
                    alt={product.name}
                    className="w-full h-full object-contain p-1 bg-white"
                  />
                ) : (
                  // VIDEO (YouTube o TikTok)
                  <iframe
                    src={activeMedia.url}
                    title="Video Producto"
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                )}
              </div>

              {/* Tira de Miniaturas */}
              {mediaList.length > 1 && (
                <div className="flex gap-4 overflow-x-auto pb-2 px-1 justify-center md:justify-start">
                  {mediaList.map((item) => (
                    <Motion.button
                      key={item.id}
                      onClick={() => setActiveMedia(item)}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.96 }}
                      className={`
                        relative group h-20 w-20 md:h-24 md:w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-all duration-200
                        ${
                          activeMedia?.id === item.id
                            ? "border-indigo-600 ring-2 ring-indigo-100 shadow-md scale-102"
                            : "border-gray-200 hover:border-gray-400 opacity-70 hover:opacity-100"
                        }
                      `}
                    >
                      {/* ... dentro del .map del carrusel ... */}
                      <img
                        src={
                          item.type.includes("video")
                            ? item.thumbnail
                            : item.url
                        }
                        alt="Vista Previa"
                        className={`w-full h-full ${
                          item.type === "video_tiktok"
                            ? "object-contain p-2 bg-black"
                            : "object-cover"
                        }`}
                        // 👇 AGREGA ESTO: Si falla la carga, pone una imagen gris por defecto
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            "https://via.placeholder.com/150/cccccc/000000?text=No+Img";
                        }}
                      />
                      {/* Icono Overlay si es video (YouTube o TikTok) */}
                      {(item.type === "video_youtube" ||
                        item.type === "video_tiktok") && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-colors">
                          <div
                            className={`text-white rounded-full p-2 shadow-lg ${
                              item.type === "video_tiktok"
                                ? "bg-black"
                                : "bg-red-600"
                            }`}
                          >
                            <FaPlay size={10} className="ml-0.5" />
                          </div>
                        </div>
                      )}
                    </Motion.button>
                  ))}
                </div>
              )}

            </div>

            {/* ========================================================= */}
            {/* 📝 DERECHA: INFO Y BOTONES                               */}
            {/* ========================================================= */}
            <div className="lg:col-span-5 p-6 md:p-10 bg-gray-50/50 border-l border-gray-100 flex flex-col">
              <div className="mb-6">
                <span className="inline-block bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-3">
                  {product.category?.name || "Muebles"}
                </span>
                <h1 className="text-3xl font-extrabold text-gray-900 leading-tight mb-2">
                  {product.name}
                </h1>
                <p className="text-gray-400 text-sm font-mono">
                  SKU: {product.sku}
                </p>
              </div>

              {/* CARD DE PRECIOS ACTUALIZADA */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-8">
                <div className="mb-4 border-b border-gray-100 pb-4">
                  {/* 1. PRECIO LISTA (TACHADO) - Solo si hay recargo */}
                  {product.prices?.list > product.prices?.cash && (
                    <p className="text-gray-400 text-base mb-1 font-medium flex items-center gap-2">
                      Precio Lista:
                      <span className="line-through decoration-red-400 text-gray-500">
                        {formatPrice(product.prices.list)}
                      </span>
                    </p>
                  )}

                  {/* 2. PRECIO CONTADO (Destacado) */}
                  <div className="flex flex-col">
                    <span className="text-4xl font-black text-gray-800">
                      {formatPrice(product.prices.cash)}
                    </span>
                    <span className="text-green-600 font-bold text-sm bg-green-50 w-fit px-2 rounded mt-1">
                      ✅ Precio Contado / Transferencia
                    </span>
                  </div>
                </div>

                {/* 3. FINANCIACIÓN */}
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Opciones de Financiación
                  </p>

                  {product.prices.financing?.length > 0 ? (
                    product.prices.financing.map((plan, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg border border-gray-100 group hover:border-indigo-200 transition-colors"
                      >
                        <span className="font-semibold text-gray-700 group-hover:text-indigo-700 transition-colors">
                          {plan.planName}
                        </span>
                        <span className="text-indigo-600 font-bold text-base">
                          {plan.installments} cuotas de{" "}
                          {formatPrice(plan.installmentValue)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="flex gap-2 items-center text-gray-400 italic text-sm p-2 bg-gray-50 rounded">
                      <span>ℹ️</span> Consultar planes con tarjeta en el local.
                    </div>
                  )}
                </div>
              </div>

              {/* ZONA DE BOTONES (CARRITO + WHATSAPP) */}
              <div className="flex flex-col gap-3 mb-8">
                {/* 1. AGREGAR AL CARRITO (Principal) */}
                <button
                  onClick={() => addToCart(product)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-3 text-lg"
                >
                  <FaShoppingCart size={22} />
                  Agregar al Carrito
                </button>

                {/* 2. CONSULTA DIRECTA (Secundario) */}
                <button
                  onClick={handleWhatsAppBuy}
                  className="w-full bg-white border-2 border-green-500 text-green-600 hover:bg-green-50 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FaWhatsapp size={22} />
                  Consultar solo este producto
                </button>
              </div>

              {/* CARACTERÍSTICAS Y GARANTÍA */}
              <div className="prose prose-sm text-gray-600 mb-6">
                <h3 className="text-gray-900 font-bold mb-2">Descripción</h3>
                <p className="whitespace-pre-line">
                  {product.description || "Sin descripción."}
                </p>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-4 border-t border-gray-200 pt-6">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <FaTruck className="text-indigo-500 text-lg" /> Envío a
                  Domicilio
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <FaShieldAlt className="text-indigo-500 text-lg" /> Garantía
                  Escrita
                </div>
              </div>
            </div>
          </div>
        </Motion.div>

        {relatedProducts.length > 0 && (
          <Motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-8"
          >
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">
                  También puede interesarte
                </p>
                <h2 className="text-2xl font-extrabold text-gray-900">
                  Productos destacados
                </h2>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollRelatedProducts(-1)}
                  className="h-10 w-10 rounded-full border border-gray-200 bg-white text-gray-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all active:scale-95 flex items-center justify-center"
                  aria-label="Ver productos anteriores"
                >
                  <FaChevronLeft />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRelatedProducts(1)}
                  className="h-10 w-10 rounded-full border border-gray-200 bg-white text-gray-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all active:scale-95 flex items-center justify-center"
                  aria-label="Ver productos siguientes"
                >
                  <FaChevronRight />
                </button>
              </div>
            </div>

            <div
              ref={relatedCarouselRef}
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 pr-1 scrollbar-hide"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {relatedProducts.map((relatedProduct) => (
                <div
                  key={relatedProduct._id}
                  className="shrink-0 snap-start basis-[82%] sm:basis-[48%] lg:basis-[23.5%]"
                >
                  <ProductCard product={relatedProduct} />
                </div>
              ))}
            </div>

            <div className="mt-2 text-center text-xs text-gray-400 sm:hidden">
              Deslizá para ver más
            </div>
          </Motion.section>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
