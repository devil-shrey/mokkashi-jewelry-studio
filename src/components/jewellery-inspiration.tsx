import earringsRuby from "@/assets/earrings-ruby.jpg.asset.json";
import earringsJhumka from "@/assets/earrings-jhumka.jpg.asset.json";
import necklaceKundan from "@/assets/necklace-kundan.jpg.asset.json";
import necklaceGold from "@/assets/necklace-gold.jpg.asset.json";
import banglesCarved from "@/assets/bangles-carved.jpg.asset.json";
import banglesStone from "@/assets/bangles-stone.jpg.asset.json";
import ringPurple from "@/assets/ring-purple.jpg.asset.json";
import ringPink from "@/assets/ring-pink.jpg.asset.json";
import bridalRed from "@/assets/bridal-red.jpg.asset.json";
import bridalTraditional from "@/assets/bridal-traditional.jpg.asset.json";

const inspiration = [
  { title: "Ruby-accent jhumkas", category: "earrings", image: earringsRuby, id: "29415954", credit: "Arun Kumar" },
  { title: "The classic jhumka", category: "earrings", image: earringsJhumka, id: "37601639", credit: "Dhrupal Shiyal" },
  { title: "Blue Kundan necklace", category: "necklaces", image: necklaceKundan, id: "33154729", credit: "Ishhaara Jewellery" },
  { title: "Golden celebration set", category: "necklaces", image: necklaceGold, id: "32989027", credit: "Kunal Lakhotia" },
  { title: "Intricately carved bangles", category: "bangles", image: banglesCarved, id: "12579906", credit: "stardust multimedia" },
  { title: "Gemstone-accent bangles", category: "bangles", image: banglesStone, id: "37485309", credit: "Kunal Lakhotia" },
  { title: "A touch of amethyst", category: "rings", image: ringPurple, id: "19132380", credit: "Lisa Fotios" },
  { title: "Blush gemstone ring", category: "rings", image: ringPink, id: "20796897", credit: "theVallaki Jewels" },
  { title: "The bridal statement", category: "bridal", image: bridalRed, id: "28347078", credit: "Dream_ maKkerzz" },
  { title: "Tradition in gold", category: "bridal", image: bridalTraditional, id: "37485302", credit: "Kunal Lakhotia" },
];

export function JewelleryInspiration({ category, query }: { category: string; query: string }) {
  const pieces = inspiration.filter((piece) =>
    (category === "all" || !category || category === piece.category) &&
    `${piece.title} ${piece.category}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="inspiration-edit" aria-label="Jewellery inspiration">
      <div className="inspiration-edit__heading">
        <h3>A glimpse of the sparkle</h3>
        <p>Style inspiration · Free stock photographs, not Mokkashi products for sale.</p>
      </div>
      {pieces.length ? <div className="product-grid">
        {pieces.map((piece) => <article className="product-card inspiration-card" key={piece.id}>
          <div className="product-card__image-link">
            <img className="product-card__image" src={piece.image.url} alt={piece.title} width={480} height={585} loading="lazy" />
            <span className="inspiration-card__label">Style inspiration</span>
          </div>
          <div className="product-card__details"><div>
            <h4 className="product-card__title">{piece.title}</h4>
            <p className="product-card__type">{piece.category}</p>
          </div><span className="inspiration-card__star" aria-hidden="true">✦</span></div>
          <a className="inspiration-card__credit" href={`https://www.pexels.com/photo/${piece.id}/`} target="_blank" rel="noreferrer">Photo: {piece.credit} / Pexels ↗</a>
        </article>)}
      </div> : <p role="status">No inspiration photos match this search. Try another style or category.</p>}
    </div>
  );
}
