const config = {
  title: "I'm Iman Baha | Full-Stack Developer",
  description: {
    long: "Explore the portfolio of Iman Baha, a full-stack developer and creative technologist specializing in interactive web experiences, 3D animations, and innovative projects. Discover my latest work and let's build something amazing together!",
    short:
      "Discover the portfolio of Iman Baha, a full-stack developer creating interactive web experiences and innovative projects.",
  },
  keywords: [
    "Iman Baha",
    "portfolio",
    "full-stack developer",
    "creative technologist",
    "web development",
    "interactive websites",
    "Coding Ducks",
    "The Booking Desk",
    "web design",
    "GSAP",
    "React",
    "Next.js",
    "Spline",
    "Framer Motion",
  ],
  author: "Iman Baha",
  email: "imanbaha@gmail.com",
  site: "https://imhuzaifportfolio.vercel.app",

  get ogImg() {
    return this.site + "/assets/seo/og-image.png";
  },
  social: {
    github: "https://github.com/ImanBaha",
    linkedin: "https://www.linkedin.com/in/mhdnuriman-baha",
    twitter: "https://twitter.com/huzaifahmedz",
    instagram: "https://instagram.com/huzaifahmedz",
  },
};
export { config };
