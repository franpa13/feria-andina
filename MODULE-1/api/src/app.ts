import express from "express";

export const app = express();

app.use(express.json());

app.get("/salud", (_req, res) => {
  res.json({ estado: "ok" });
});
