import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { admins, drivers, clients, checkpoints } from "./src/db/schema.ts";
import { eq, inArray, desc } from "drizzle-orm";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.get("/api/sync", async (req, res) => {
  try {
    const allAdmins = await db.select().from(admins);
    const allDrivers = await db.select().from(drivers);
    const allClients = await db.select().from(clients);
    const allCheckpoints = await db.select().from(checkpoints).orderBy(desc(checkpoints.timestamp));
    
    // Convert JSON field `location` back if needed. Drizzle pg json handles it natively usually.
    res.json({
      status: "ok",
      admins: allAdmins,
      drivers: allDrivers,
      clients: allClients,
      checkpoints: allCheckpoints,
    });
  } catch (error: any) {
    console.error("Database query failed:", error);
    res.status(500).json({ error: "Failed to fetch state." });
  }
});

app.post("/api/sync", async (req, res) => {
  const { drivers: newDrivers, checkpoints: newCheckpoints, admins: newAdmins, clients: newClients } = req.body;
  
  try {
    if (newDrivers) {
      for (const d of newDrivers) {
        await db.insert(drivers).values(d).onConflictDoUpdate({ target: drivers.cpf, set: d });
      }
    }
    if (newAdmins) {
      for (const a of newAdmins) {
        await db.insert(admins).values(a).onConflictDoUpdate({ target: admins.cpf, set: a });
      }
    }
    if (newClients) {
      for (const c of newClients) {
        await db.insert(clients).values(c).onConflictDoUpdate({ target: clients.id, set: c });
      }
    }
    if (newCheckpoints) {
      for (const cp of newCheckpoints) {
        await db.insert(checkpoints).values(cp).onConflictDoUpdate({ target: checkpoints.id, set: cp });
      }
    }
    
    const allAdmins = await db.select().from(admins);
    const allDrivers = await db.select().from(drivers);
    const allClients = await db.select().from(clients);
    const allCheckpoints = await db.select().from(checkpoints).orderBy(desc(checkpoints.timestamp));
    
    res.json({
      status: "ok",
      message: "State updated successfully",
      admins: allAdmins,
      drivers: allDrivers,
      clients: allClients,
      checkpoints: allCheckpoints,
    });
  } catch (error: any) {
    console.error("Database mutation failed:", error);
    res.status(500).json({ error: "Failed to update state." });
  }
});

app.post("/api/drivers", async (req, res) => {
  const { driver } = req.body;
  try {
    await db.insert(drivers).values(driver).onConflictDoUpdate({ target: drivers.cpf, set: driver });
    const allDrivers = await db.select().from(drivers);
    res.json({ status: "ok", drivers: allDrivers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/drivers/:cpf", async (req, res) => {
  const { cpf } = req.params;
  console.log(`[SERVER] DELETE /api/drivers/${cpf} called`);
  try {
    await db.delete(drivers).where(eq(drivers.cpf, cpf));
    const allDrivers = await db.select().from(drivers);
    res.json({ status: "ok", drivers: allDrivers });
  } catch (error: any) {
    console.error(`[SERVER] Error deleting driver ${cpf}:`, error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/clients/:id", async (req, res) => {
  const { id } = req.params;
  console.log(`[SERVER] DELETE /api/clients/${id} called`);
  try {
    const result = await db.delete(clients).where(eq(clients.id, id));
    console.log(`[SERVER] Delete client result:`, result);
    const allClients = await db.select().from(clients);
    res.json({ status: "ok", clients: allClients });
  } catch (error: any) {
    console.error(`[SERVER] Error deleting client ${id}:`, error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/admins/:cpf", async (req, res) => {
  const { cpf } = req.params;
  console.log(`[SERVER] DELETE /api/admins/${cpf} called`);
  try {
    await db.delete(admins).where(eq(admins.cpf, cpf));
    const allAdmins = await db.select().from(admins);
    res.json({ status: "ok", admins: allAdmins });
  } catch (error: any) {
    console.error(`[SERVER] Error deleting admin ${cpf}:`, error);
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/checkpoints/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(checkpoints).where(eq(checkpoints.id, id));
    const allCheckpoints = await db.select().from(checkpoints).orderBy(desc(checkpoints.timestamp));
    res.json({ status: "ok", checkpoints: allCheckpoints });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/checkpoints/delete-bulk", async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.json({ status: "ok" });
  }
  try {
    await db.delete(checkpoints).where(inArray(checkpoints.id, ids));
    const allCheckpoints = await db.select().from(checkpoints).orderBy(desc(checkpoints.timestamp));
    res.json({ status: "ok", checkpoints: allCheckpoints });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FiveLog Server is running on port ${PORT}`);
  });
}

setupVite();
