'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface Asset {
  id: number;
  name: string;
  amount: number;
  category: string;
  buy_date: string;
}

export default function AssetApp() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [buyDate, setBuyDate] = useState(new Date().toISOString().split('T')[0]) // 默认显示今天
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchAssets() }, [])

  async function fetchAssets() {
    setLoading(true)
    const { data } = await supabase.from('assets').select('*').order('id', { ascending: false })
    if (data) setAssets(data as Asset[])
    setLoading(false)
  }

  async function addAsset() {
    if (!name || !amount) return
    const { error } = await supabase.from('assets').insert([{ 
      name, 
      amount: parseFloat(amount),
      category: category || '未分类',
      buy_date: buyDate // 保存你选择的日期
    }])
    
    if (!error) {
      setName(''); setAmount(''); setCategory('');
      fetchAssets()
    } else {
      alert('保存失败，请确认数据库已添加 buy_date 字段')
    }
  }

  async function deleteAsset(id: number) {
    await supabase.from('assets').delete().eq('id', id)
    fetchAssets()
  }

  const totalValue = assets.reduce((sum, item) => sum + Number(item.amount), 0)

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#000', color: '#fff', padding: '24px', fontFamily: '-apple-system, system-ui, sans-serif' }}>
      <div style={{ maxWidth: '480px', margin: 'auto' }}>
        
        <h1 style={{ fontSize: '32px', fontWeight: '800', marginBottom: '32px' }}>资产录入</h1>

        {/* 1. 统计卡片 */}
        <div style={{ backgroundColor: '#1c1c1e', borderRadius: '24px', padding: '24px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '15px', color: '#eee' }}>资产价值总计</div>
            <div style={{ backgroundColor: '#000', borderRadius: '14px', padding: '10px 18px', border: '1px solid #2c2c2e' }}>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>¥{totalValue.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* 2. 录入表单 */}
        <div style={{ backgroundColor: '#1c1c1e', borderRadius: '24px', padding: '24px', marginBottom: '32px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>资产名称</label>
            <input placeholder="例如：MacBook Pro" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>分类</label>
            <input placeholder="例如：数码 / 家具" value={category} onChange={e => setCategory(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>价格 (¥)</label>
              <input type="number" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>购买日期</label>
              {/* 这里就是日期选择器 */}
              <input type="date" value={buyDate} onChange={e => setBuyDate(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <button onClick={addAsset} style={{ width: '100%', backgroundColor: '#fff', color: '#000', border: 'none', borderRadius: '16px', padding: '18px', fontSize: '17px', fontWeight: 'bold', cursor: 'pointer' }}>
            保存到云端
          </button>
        </div>

        {/* 3. 资产列表 */}
        {assets.map(item => (
          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 8px', borderBottom: '1px solid #1c1c1e' }}>
            <div>
              <div style={{ fontSize: '16px', fontWeight: '500' }}>{item.name}</div>
              <div style={{ color: '#666', fontSize: '12px', marginTop: '4px' }}>
                {item.category} · 购于 {item.buy_date}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: '#007aff', fontWeight: '700' }}>¥{Number(item.amount).toLocaleString()}</div>
              <button onClick={() => deleteAsset(item.id)} style={{ color: '#444', border: 'none', background: 'none', fontSize: '12px', cursor: 'pointer' }}>删除</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: '13px', color: '#888', marginBottom: '8px' }
const inputStyle = { width: '100%', backgroundColor: '#000', border: '1px solid #2c2c2e', borderRadius: '12px', padding: '12px', color: '#fff', fontSize: '16px', outline: 'none' }