import { define } from "../utils.ts";

export default define.page(function App({ Component }) {
  return (
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Viatges · Administració</title>
        <meta name="color-scheme" content="dark light" />
        {/* Default theme = dark. Flip to "light" for the light palette. */}
        <script src="/theme-init.js" />
      </head>
      <body class="bg-base">
        <Component />
      </body>
    </html>
  );
});
