import express from 'express';
import { loadUsage } from './data/loadUsage.js';
import { buildDashboard } from './analytics/buildDashboard.js';
const app=express();
let usage; try { usage=loadUsage(); } catch(error) { console.error((error as Error).message); process.exit(1); }
app.get('/api/health',(_req,res)=>res.json({ok:true}));
app.get('/api/dashboard',(req,res)=>{try{res.json(buildDashboard(usage,req.query as Record<string,string|undefined>));}catch(error){res.status(400).json({error:(error as Error).message});}});
app.use((_req,res)=>res.status(404).json({error:'Not found'}));
const port=Number(process.env.PORT)||3001; app.listen(port,()=>console.log(`Service Usage API listening on http://localhost:${port}`));
