export default function BlogImageGallery({ images }: { images: string[] }) {
  if (!images.length) return null;

  return (
    <div className="mt-10">
      <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.16em] text-slate-500">Article gallery</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {images.map((image, index) => (
          <figure key={`${image}-${index}`} className={`overflow-hidden rounded-2xl bg-slate-100 ${images.length > 2 && index === 0 ? "sm:col-span-2" : ""}`}>
            <img
              src={image}
              alt={`Article image ${index + 1}`}
              loading="lazy"
              className={`w-full object-cover transition duration-500 hover:scale-[1.02] ${images.length > 2 && index === 0 ? "aspect-[16/8]" : "aspect-[4/3]"}`}
            />
          </figure>
        ))}
      </div>
    </div>
  );
}
