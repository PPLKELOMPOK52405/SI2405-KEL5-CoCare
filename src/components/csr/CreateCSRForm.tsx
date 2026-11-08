'use client';
import { useState } from 'react';

export default function CreateCSRForm() {
  const [formData, setFormData] = useState({
    fokusCSR: '',
    temaSDGs: '',
    rentangAnggaran: '',
    wilayahPrioritas: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Integrasi ke backend Express.js
    console.log('Data Prioritas CSR:', formData);
    alert('Profil Prioritas CSR berhasil disimpan!');
  };

  return (
    <div className="max-w-3xl mx-auto p-8 bg-white rounded-xl shadow-sm border border-gray-100 mt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Tentukan Prioritas CSR Perusahaan</h2>
      
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Fokus CSR</label>
          <input 
            type="text" 
            name="fokusCSR"
            placeholder="Contoh: Pemberdayaan UMKM, Lingkungan..."
            onChange={handleChange}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-green-600 focus:ring-green-600 p-2.5 border"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Pilar SDGs</label>
          <select 
            name="temaSDGs"
            onChange={handleChange}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-green-600 focus:ring-green-600 p-2.5 border"
            required
          >
            <option value="">-- Pilih Target SDGs Utama --</option>
            <option value="4">SDG 4 - Pendidikan Bermutu</option>
            <option value="8">SDG 8 - Pekerjaan Layak & Pertumbuhan Ekonomi</option>
            <option value="13">SDG 13 - Penanganan Perubahan Iklim</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Rentang Anggaran (Rp)</label>
            <input 
              type="text" 
              name="rentangAnggaran"
              placeholder="Contoh: 100.000.000"
              onChange={handleChange}
              className="w-full rounded-lg border-gray-300 shadow-sm focus:border-green-600 focus:ring-green-600 p-2.5 border"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Wilayah Prioritas</label>
            <input 
              type="text" 
              name="wilayahPrioritas"
              placeholder="Contoh: Jawa Tengah"
              onChange={handleChange}
              className="w-full rounded-lg border-gray-300 shadow-sm focus:border-green-600 focus:ring-green-600 p-2.5 border"
              required
            />
          </div>
        </div>

        <button 
          type="submit" 
          className="w-full mt-4 flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-green-700 hover:bg-green-800 transition-colors"
        >
          Simpan Preferensi CSR
        </button>
      </form>
    </div>
  );
}