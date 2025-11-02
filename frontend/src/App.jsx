import React, { useEffect, useState } from 'react'
import axios from 'axios'

const API = 'http://localhost:5005';

function ModelBuilder({ onPublished }){
  const [name, setName] = useState('');
  const [fields, setFields] = useState([{name:'', type:'string', required:false}]);
  const [ownerField, setOwnerField] = useState('');
  const [rbacText, setRbacText] = useState(JSON.stringify({
    "Admin":["all"],
    "Manager":["create","read","update"],
    "Viewer":["read"]
  }, null, 2));

  function addField(){ setFields([...fields, {name:'', type:'string', required:false}]); }
  function updateField(i, key, val){ const f=[...fields]; f[i][key]=val; setFields(f); }
  async function publish(){
    const model = { name, fields, ownerField: ownerField||null, rbac: JSON.parse(rbacText) };
    await axios.post(API + '/api/publishModel', model);
    alert('Published');
    onPublished && onPublished();
  }

  return (<div style={{border:'1px solid #ddd',padding:12,margin:12}}>
    <h3>Model Builder</h3>
    <input placeholder="Model Name" value={name} onChange={e=>setName(e.target.value)} />
    <div>
      <h4>Fields</h4>
      {fields.map((f,i)=>(<div key={i}>
        <input placeholder="name" value={f.name} onChange={e=>updateField(i,'name',e.target.value)} />
        <select value={f.type} onChange={e=>updateField(i,'type',e.target.value)}>
          <option value="string">string</option>
          <option value="number">number</option>
          <option value="boolean">boolean</option>
        </select>
        <label>
          Required
          <input type="checkbox" checked={f.required} onChange={e=>updateField(i,'required',e.target.checked)} />
        </label>
      </div>))}
      <button onClick={addField}>Add Field</button>
    </div>
    <div>
      <h4>Owner Field (optional)</h4>
      <input placeholder="ownerId" value={ownerField} onChange={e=>setOwnerField(e.target.value)} />
    </div>
    <div>
      <h4>RBAC (JSON)</h4>
      <textarea rows={6} cols={50} value={rbacText} onChange={e=>setRbacText(e.target.value)} />
    </div>
    <button onClick={publish}>Publish Model</button>
  </div>);
}

function AdminUI(){
  const [models, setModels] = useState([]);
  const [selected, setSelected] = useState(null);
  const [records, setRecords] = useState([]);
  const [role, setRole] = useState('Admin');
  const [userid, setUserid] = useState('1');

  async function loadModels(){
    const res = await axios.get(API + '/api/models');
    setModels(res.data);
    if(res.data.length && !selected) setSelected(res.data[0]);
  }
  useEffect(()=>{ loadModels(); }, []);

  useEffect(()=>{
    if(selected){
      fetchRecords();
    }
  }, [selected, role, userid]);

  async function fetchRecords(){
    try{
      const res = await axios.get(API + '/api/' + selected.name.toLowerCase() + 's', { headers: { 'x-role': role, 'x-userid': userid }});
      setRecords(res.data);
    }catch(e){ alert(e.response?.data?.error || e.message); setRecords([]); }
  }

  async function createRecord(){
    const payload = {};
    selected.fields.forEach(f=> payload[f.name] = f.type === 'number' ? 0 : '');
    // if owner field exists, set ownerId from userid
    if(selected.ownerField) payload[selected.ownerField] = userid;
    try{
      const res = await axios.post(API + '/api/' + selected.name.toLowerCase() + 's', payload, { headers:{ 'x-role': role, 'x-userid': userid }});
      fetchRecords();
    }catch(e){ alert(e.response?.data?.error || e.message); }
  }

  async function del(id){
    if(!confirm('Delete?')) return;
    try{
      await axios.delete(API + '/api/' + selected.name.toLowerCase() + 's/' + id, { headers:{ 'x-role': role, 'x-userid': userid }});
      fetchRecords();
    }catch(e){ alert(e.response?.data?.error || e.message); }
  }

  return (<div style={{padding:12}}>
    <div>
      <label>Role:
        <select value={role} onChange={e=>setRole(e.target.value)}>
          <option>Admin</option><option>Manager</option><option>Viewer</option>
        </select>
      </label>
      <label>UserId: <input value={userid} onChange={e=>setUserid(e.target.value)} /></label>
      <button onClick={loadModels}>Reload Models</button>
    </div>
    <div style={{display:'flex',gap:20,marginTop:12}}>
      <div style={{flex:1}}>
        <h4>Models</h4>
        <ul>
          {models.map(m=> (<li key={m.name}><button onClick={()=>setSelected(m)}>{m.name}</button></li>))}
        </ul>
      </div>
      <div style={{flex:3}}>
        {selected ? (<div>
          <h3>{selected.name}</h3>
          <button onClick={createRecord}>Create Sample</button>
          <table border="1" cellPadding="6">
            <thead><tr><th>ID</th>{selected.fields.map(f=><th key={f.name}>{f.name}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {records.map(r=> (<tr key={r.id}><td>{r.id}</td>{selected.fields.map(f=><td key={f.name}>{String(r[f.name])}</td>)}<td>
                <button onClick={()=>del(r.id)}>Delete</button>
              </td></tr>))}
            </tbody>
          </table>
        </div>) : <div>Select a model</div>}
      </div>
    </div>
  </div>);
}

export default function App(){
  const [tick, setTick] = useState(0);
  return (<div style={{fontFamily:'Arial, sans-serif',padding:20}}>
    <h1>Auto-Generated CRUD + RBAC - Admin</h1>
    <div style={{display:'flex',gap:20}}>
      <div style={{flex:1}}>
        <ModelBuilder onPublished={()=>setTick(t=>t+1)} />
      </div>
      <div style={{flex:2}}>
        <AdminUI key={tick} />
      </div>
    </div>
  </div>);
}
