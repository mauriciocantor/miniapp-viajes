import { useState, useEffect, useRef } from 'react';
import SuperAppSDK from './lib/superapp';
import type { User, Location, Driver, TripStatus } from './lib/types';

const DESTINATIONS = [
  { name: 'Centro Comercial Andino', address: 'Cl. 82 #11-37, Bogotá', price: 12000, time: 8 },
  { name: 'Aeropuerto El Dorado', address: 'Av. El Dorado, Bogotá', price: 35000, time: 25 },
  { name: 'Parque 93', address: 'Cl. 93, Bogotá', price: 8000, time: 5 },
  { name: 'Universidad Nacional', address: 'Carrera 45, Bogotá', price: 10000, time: 7 },
  { name: 'Zona Rosa', address: 'Cl. 82 con Cr. 13, Bogotá', price: 9000, time: 6 },
];

const MOCK_DRIVERS: Driver[] = [
  { id: '1', name: 'Carlos Mendoza', rating: 4.9, vehicle: 'Toyota Corolla', plate: 'ABC-123', avatar: 'https://i.pravatar.cc/80?img=11', eta: 3 },
  { id: '2', name: 'Luis Ramírez', rating: 4.7, vehicle: 'Chevrolet Spark', plate: 'XYZ-456', avatar: 'https://i.pravatar.cc/80?img=15', eta: 5 },
  { id: '3', name: 'Juan Torres', rating: 4.8, vehicle: 'Renault Logan', plate: 'DEF-789', avatar: 'https://i.pravatar.cc/80?img=18', eta: 4 },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [status, setStatus] = useState<TripStatus>('idle');
  const [selectedDest, setSelectedDest] = useState<typeof DESTINATIONS[0] | null>(null);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [progress, setProgress] = useState(0);
  const [search, setSearch] = useState('');
  const timerRef = useRef<any>(null);

  useEffect(() => {
    const waitForSDK = async () => {
      let attempts = 0;
      while (!(window as any).SuperApp?.getOpenUserInfo && attempts < 20) {
        await new Promise(r => setTimeout(r, 300));
        attempts++;
      }
      (window as any).SuperApp.getOpenUserInfo({
        success: (res: any) => setUser(res),
        fail: () => {},
      });
      getLocation();
    };
    waitForSDK();
    return () => clearTimeout(timerRef.current);
  }, []);

  async function getLocation() {
    setStatus('locating');
    try {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(resolve, 5000);
        (window as any).SuperApp.getLocation({
          type: 'wgs84',
          success: (res: any) => {
            clearTimeout(timeout);
            setLocation(
              res.lat
                ? { lat: res.lat, lng: res.lng, city: res.city ?? 'Mi ubicación' }
                : { lat: 4.7110, lng: -74.0721, city: 'Bogotá' }
            );
            resolve();
          },
          fail: () => {
            clearTimeout(timeout);
            setLocation({ lat: 4.7110, lng: -74.0721, city: 'Bogotá' });
            resolve();
          },
        });
      });
    } catch {
      setLocation({ lat: 4.7110, lng: -74.0721, city: 'Bogotá' });
    } finally {
      setStatus('selecting');
    }
  }

  async function handleSelectDestination(dest: typeof DESTINATIONS[0]) {
    setSelectedDest(dest);
  }

  async function handleRequestTrip() {
    if (!selectedDest) return;

    (window as any).SuperApp.confirm({
      title: '¿Confirmar viaje?',
      content: `${selectedDest.name}\nPrecio estimado: $${selectedDest.price.toLocaleString('es-CO')}`,
      confirmButtonText: 'Confirmar',
      cancelButtonText: 'Cancelar',
      success: (res: any) => {
        if (!res.confirmed) return;
        setStatus('searching');
        setProgress(0);
        let p = 0;
        timerRef.current = setInterval(() => {
          p += 10;
          setProgress(p);
          if (p >= 100) {
            clearInterval(timerRef.current);
            const randomDriver = MOCK_DRIVERS[Math.floor(Math.random() * MOCK_DRIVERS.length)];
            setDriver(randomDriver);
            setStatus('found');
            (window as any).SuperApp.showToast({
              content: `¡${randomDriver.name} está en camino!`,
              type: 'success',
              duration: 3000,
            });
          }
        }, 300);
      },
      fail: () => {},
    });
  }

  async function handleStartTrip() {
    setStatus('traveling');
    timerRef.current = setTimeout(() => {
      setStatus('arrived');
      (window as any).SuperApp.showToast({
        content: '¡Llegaste a tu destino!',
        type: 'success',
        duration: 3000,
      });
    }, 4000);
  }

  async function handlePayTrip() {
    if (!selectedDest || !driver) return;

    (window as any).SuperApp.tradePay({
      amount: selectedDest.price,
      currency: 'COP',
      description: `Viaje a ${selectedDest.name} con ${driver.name}`,
      orderId: `viaje_${Date.now()}`,
      success: (res: any) => {
        (window as any).SuperApp.alert({
          title: '¡Pago exitoso!',
          content: `Viaje completado\nTransacción: ${res.transaction_id}`,
          buttonText: 'Cerrar',
        });
        setStatus('selecting');
        setSelectedDest(null);
        setDriver(null);
      },
      fail: (err: any) => {
        (window as any).SuperApp.showToast({
          content: err.errorMessage || 'Pago cancelado',
          type: 'fail',
        });
      },
    });
  }

  const filteredDests = DESTINATIONS.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ fontFamily: '-apple-system, sans-serif', background: '#f5f5f5', minHeight: '100vh' }}>

      {/* Header */}
      <div style={{ background: '#1A1A2E', padding: '16px 16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>
              Hola, {user?.name.split(' ')[0]} 👋
            </div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 20 }}>
              🚗 SuperViajes
            </div>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.1)',
            borderRadius: 20, padding: '6px 12px',
            color: 'white', fontSize: 13,
          }}>
            📍 {location?.city ?? 'Localizando...'}
          </div>
        </div>
      </div>

      {/* Mapa simulado */}
      <div style={{
        background: 'linear-gradient(135deg, #2d4a7a 0%, #1a3a5c 50%, #2d6a4f 100%)',
        height: 220, position: 'relative', overflow: 'hidden',
      }}>
        {/* Grid del mapa */}
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: 0, right: 0,
            top: `${i * 40}px`, height: '1px',
            background: 'rgba(255,255,255,0.08)',
          }} />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', top: 0, bottom: 0,
            left: `${i * 50}px`, width: '1px',
            background: 'rgba(255,255,255,0.08)',
          }} />
        ))}

        {/* Calles */}
        <div style={{
          position: 'absolute', top: 80, left: 0, right: 0,
          height: 6, background: 'rgba(255,255,255,0.15)',
        }} />
        <div style={{
          position: 'absolute', top: 140, left: 0, right: 0,
          height: 4, background: 'rgba(255,255,255,0.1)',
        }} />
        <div style={{
          position: 'absolute', left: 120, top: 0, bottom: 0,
          width: 6, background: 'rgba(255,255,255,0.15)',
        }} />

        {/* Marcador de ubicación */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 32 }}>📍</div>
          <div style={{
            background: 'white', borderRadius: 20,
            padding: '4px 10px', fontSize: 12,
            fontWeight: 600, marginTop: 4,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}>
            Tu ubicación
          </div>
        </div>

        {/* Conductor en mapa (cuando está encontrado) */}
        {(status === 'found' || status === 'traveling') && (
          <div style={{
            position: 'absolute', top: '30%', left: '30%',
            fontSize: 28, animation: 'pulse 1s infinite',
          }}>
            🚗
          </div>
        )}

        {/* Estado searching */}
        {status === 'searching' && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{ color: 'white', fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
              Buscando conductor...
            </div>
            <div style={{
              width: 200, height: 6, background: 'rgba(255,255,255,0.2)',
              borderRadius: 3, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', width: `${progress}%`,
                background: '#6C63FF', borderRadius: 3,
                transition: 'width 0.3s',
              }} />
            </div>
          </div>
        )}

        {/* Estado locating */}
        {status === 'locating' && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: 'white',
            fontSize: 15, gap: 10,
          }}>
            <span>📡</span> Obteniendo ubicación GPS...
          </div>
        )}
      </div>

      {/* Panel inferior */}
      <div style={{ padding: 16, paddingBottom: selectedDest ? 140 : 16 }}>

        {/* Selección de destino */}
        {status === 'selecting' && (
          <>
            <div style={{
              background: 'white', borderRadius: 16,
              padding: 16, marginBottom: 12,
              border: '1px solid #eee',
            }}>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>
                ¿A dónde vas?
              </div>
              <div style={{
                display: 'flex', alignItems: 'center',
                gap: 10, background: '#f5f5f5',
                borderRadius: 12, padding: '10px 14px',
              }}>
                <span>🔍</span>
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar destino..."
                  style={{
                    border: 'none', background: 'transparent',
                    fontSize: 14, flex: 1, outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredDests.map(dest => (
                <div
                  key={dest.name}
                  onClick={() => handleSelectDestination(dest)}
                  style={{
                    background: selectedDest?.name === dest.name ? '#F0EEFF' : 'white',
                    borderRadius: 14, padding: 14,
                    border: `1.5px solid ${selectedDest?.name === dest.name ? '#6C63FF' : '#eee'}`,
                    cursor: 'pointer', display: 'flex',
                    alignItems: 'center', gap: 12,
                  }}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: '#f0eeff', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    fontSize: 20, flexShrink: 0,
                  }}>
                    📍
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{dest.name}</div>
                    <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{dest.address}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, color: '#1A1A2E', fontSize: 14 }}>
                      ${dest.price.toLocaleString('es-CO')}
                    </div>
                    <div style={{ fontSize: 11, color: '#888' }}>{dest.time} min</div>
                  </div>
                </div>
              ))}
            </div>

            {selectedDest && (
            <div style={{
              position: 'fixed',
              bottom: 0, left: 0, right: 0,
              padding: '12px 16px 28px',
              background: 'white',
              borderTop: '1px solid #eee',
              boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
            }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginBottom: 10,
              }}>
                <div>
                  <div style={{ fontSize: 12, color: '#888' }}>Destino seleccionado</div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{selectedDest.name}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: 18, color: '#1A1A2E' }}>
                    ${selectedDest.price.toLocaleString('es-CO')}
                  </div>
                  <div style={{ fontSize: 12, color: '#888' }}>{selectedDest.time} min</div>
                </div>
              </div>
              <button
                onClick={handleRequestTrip}
                style={{
                  width: '100%',
                  background: '#1A1A2E', color: 'white',
                  border: 'none', borderRadius: 14,
                  padding: 16, fontSize: 15,
                  fontWeight: 700, cursor: 'pointer',
                }}
              >
                Solicitar viaje →
              </button>
            </div>
          )}
          </>
        )}

        {/* Conductor encontrado */}
        {status === 'found' && driver && (
          <div style={{
            background: 'white', borderRadius: 16,
            padding: 16, border: '1px solid #eee',
          }}>
            <div style={{
              color: '#6C63FF', fontWeight: 700,
              fontSize: 13, marginBottom: 12,
              textTransform: 'uppercase', letterSpacing: 1,
            }}>
              ¡Conductor encontrado!
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
              <img
                src={driver.avatar}
                style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{driver.name}</div>
                <div style={{ fontSize: 13, color: '#888' }}>
                  ⭐ {driver.rating} · {driver.vehicle}
                </div>
                <div style={{
                  display: 'inline-block', background: '#f0f0f0',
                  borderRadius: 8, padding: '2px 8px',
                  fontSize: 12, marginTop: 4, fontWeight: 600,
                }}>
                  {driver.plate}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#1A1A2E' }}>
                  {driver.eta}
                </div>
                <div style={{ fontSize: 11, color: '#888' }}>min</div>
              </div>
            </div>

            <div style={{
              background: '#f5f5f5', borderRadius: 12,
              padding: 12, marginBottom: 16,
              display: 'flex', justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: 12, color: '#888' }}>Destino</div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{selectedDest?.name}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: '#888' }}>Precio</div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#6C63FF' }}>
                  ${selectedDest?.price.toLocaleString('es-CO')}
                </div>
              </div>
            </div>

            <button
              onClick={handleStartTrip}
              style={{
                width: '100%', background: '#6C63FF',
                color: 'white', border: 'none',
                borderRadius: 14, padding: 14,
                fontSize: 15, fontWeight: 700, cursor: 'pointer',
              }}
            >
              El conductor llegó — Iniciar viaje
            </button>
          </div>
        )}

        {/* Viajando */}
        {status === 'traveling' && (
          <div style={{
            background: 'white', borderRadius: 16,
            padding: 20, textAlign: 'center',
            border: '1px solid #eee',
          }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🚗💨</div>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>
              En camino a {selectedDest?.name}
            </div>
            <div style={{ color: '#888', fontSize: 14 }}>
              Tiempo estimado: {selectedDest?.time} min
            </div>
            <div style={{
              margin: '16px 0', height: 4,
              background: '#f0f0f0', borderRadius: 2, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', background: '#6C63FF',
                borderRadius: 2, width: '60%',
                animation: 'progress 4s linear forwards',
              }} />
            </div>
          </div>
        )}

        {/* Llegó */}
        {status === 'arrived' && (
          <div style={{
            background: 'white', borderRadius: 16,
            padding: 20, border: '1px solid #eee',
          }}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 48 }}>🎉</div>
              <div style={{ fontWeight: 700, fontSize: 18, marginTop: 8 }}>
                ¡Llegaste!
              </div>
              <div style={{ color: '#888', fontSize: 14, marginTop: 4 }}>
                {selectedDest?.name}
              </div>
            </div>

            <div style={{
              background: '#f5f5f5', borderRadius: 12,
              padding: 14, marginBottom: 16,
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: 12, color: '#888' }}>Total a pagar</div>
                <div style={{ fontWeight: 700, fontSize: 22, color: '#1A1A2E' }}>
                  ${selectedDest?.price.toLocaleString('es-CO')}
                </div>
              </div>
              <div style={{ fontSize: 32 }}>💳</div>
            </div>

            <button
              onClick={handlePayTrip}
              style={{
                width: '100%', background: '#6C63FF',
                color: 'white', border: 'none',
                borderRadius: 14, padding: 14,
                fontSize: 15, fontWeight: 700, cursor: 'pointer',
              }}
            >
              Pagar ${selectedDest?.price.toLocaleString('es-CO')} COP
            </button>
          </div>
        )}
      </div>
    </div>
  );
}