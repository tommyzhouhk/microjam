import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { getUsedPrerendered, setPrerendered } from "./services/prerenderData";

export { default as posts } from "./data/blogPosts";

// Renders a route with the given API responses; `data` is the subset the page actually used.
export function render(url, apiResponses = {}) {
  setPrerendered(apiResponses);
  const html = renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );
  return { html, data: getUsedPrerendered() };
}
