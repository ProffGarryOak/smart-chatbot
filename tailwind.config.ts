import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                'sunset-bg': '#FFF7ED',
                'sunset-bg-secondary': '#FFEDD5',
                'sunset-orange': '#FB923C',
                'sunset-coral': '#F97316',
                'sunset-rose': '#FDBA74',
                'sunset-pink': '#FB7185',
                'sunset-text-primary': '#1F2933',
                'sunset-text-secondary': '#4B5563',
            },
        },
    },
    plugins: [],
};
export default config;
