/* ==========================================================================
   Real Original Book Covers (assets/covers/<id>.jpg) +
   Color-Matched Hardcover Spine Themes (rendered as real DOM with Cairo font)
   ========================================================================== */

(function () {
  const SPINE_THEMES = {
    breakthrough: { c1: "#1D1916", c2: "#0E0C0A", fg: "#F5ECD8", ac: "#E3B75B", tag: "إعلان" },
    positioning:  { c1: "#2A3660", c2: "#161D38", fg: "#F2F4FC", ac: "#B4C0EC", tag: "استراتيجية" },
    ogilvy:       { c1: "#1F2024", c2: "#0F1012", fg: "#F6F3EC", ac: "#E5533E", tag: "إعلان" },
    influence:    { c1: "#125288", c2: "#093154", fg: "#F8F5EE", ac: "#F46444", tag: "إقناع" },
    spin:         { c1: "#9C1E24", c2: "#631015", fg: "#FAF4EB", ac: "#F2CA82", tag: "مبيعات" },
    laws22:       { c1: "#1A275C", c2: "#0E1638", fg: "#F6F3EC", ac: "#EC5242", tag: "تسويق" },
    purplecow:    { c1: "#63288C", c2: "#3A1356", fg: "#FAF3FF", ac: "#E3BCFF", tag: "ابتكار" },
    challenger:   { c1: "#B4523C", c2: "#7A3323", fg: "#FAF4EC", ac: "#F6D5B2", tag: "مبيعات" },
    contagious:   { c1: "#D43C14", c2: "#932409", fg: "#FFF6EE", ac: "#FFD485", tag: "انتشار" },
    neversplit:   { c1: "#221E18", c2: "#12100C", fg: "#FAF5E8", ac: "#F5D438", tag: "تفاوض" },
    storybrand:   { c1: "#961B2E", c2: "#5F0E1B", fg: "#FAF4EE", ac: "#EFCAC0", tag: "براند" },
    offers100m:   { c1: "#45237A", c2: "#261148", fg: "#FAF6FF", ac: "#F5E078", tag: "عروض" }
  };

  window.BOOK_ART = {
    buildAll: function (books) {
      const map = {};
      books.forEach(function (book) {
        const coverUrl = "assets/covers/" + book.id + ".jpg";
        const preload = new Image();
        preload.src = coverUrl;
        const theme = SPINE_THEMES[book.id] || SPINE_THEMES.influence;
        map[book.id] = {
          coverUri: coverUrl,
          theme: theme
        };
      });
      return map;
    }
  };
})();
