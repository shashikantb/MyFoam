import "dotenv/config";
import { createApp } from "./app";

const port = process.env.PORT || 4000;
const app = createApp();

app.listen(port, () => {
  process.stdout.write(`Backend listening on port ${port}\n`);
});
