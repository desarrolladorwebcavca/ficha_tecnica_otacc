"use client";

import { useState, ChangeEvent, FormEvent, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Roboto } from "next/font/google";

const roboto = Roboto({ weight: "400", subsets: ["latin"] });

interface ComplementData {
  [key: string]: string;
}

interface FormDataItem {
  nombre: string;
  instalado: boolean | null;
  observaciones: string;
  revisado: boolean | null;
  link_imagen: string | null;
}

export default function Page() {
  const inventoryItems = [
    "Puerta Principal",
    "Puerta de Baño",
    "Ventanas",
    "Paredes y techos",
    "Pisos y enchapes cerámicos",
    "Piso en madera",
    "Baños",
    "Cocina",
    "Patio de ropas",
    "Instalaciones eléctricas",
    "Instalaciones hidrosanitarias",
  ];

  const searchParams = useSearchParams();

  const id = searchParams.get("id");

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [disableLoginButton, setDisableLoginButton] = useState(false);
  const [formData, setFormData] = useState<FormDataItem[]>([]);
  const [complementData, setComplementData] = useState<ComplementData>({});
  const [aptoId, setAptoId] = useState("");
  const [pendingImages, setPendingImages] = useState<(File | null)[]>([]);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      localStorage.setItem("id_apto", id);
      setAptoId(id);
    }
  }, [id]);

  useEffect(() => {
    if (isLoggedIn) {
      getAptoData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setIsLoggedIn(true);
    }
  }, []);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();

    setDisableLoginButton(true);

    if (login.username && login.password) {
      try {
        const response = await fetch(
          "https://6jxatfx9w4.execute-api.us-east-1.amazonaws.com/dev/login",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(login),
          }
        );

        const result = await response.json();

        switch (result?.message) {
          case "Login exitoso":
            localStorage.setItem("user", JSON.stringify(result?.user));
            setDisableLoginButton(false);
            setIsLoggedIn(true);
            break;

          default:
            alert("Credenciales invalidas.");
            setLogin({ username: "", password: "" });
            setDisableLoginButton(false);
            break;
        }
      } catch (err) {
        throw err;
      }
    }
  };

  const handleInputChange = (
    index: number,
    field: string,
    value: string | number | boolean | File | null
  ) => {
    const newData = [...formData];
    newData[index] = {
      ...newData[index],
      [field]: value,
    };
    setFormData(newData);
  };

  const handleImageUpload = (
    index: number,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0] || null;

    const newPendingImages = [...pendingImages];
    newPendingImages[index] = file;
    setPendingImages(newPendingImages);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      const aptoDataWithInfoUpdated = {
        ...complementData,
        elementos: formData,
      };

      const response = await fetch(
        `https://6jxatfx9w4.execute-api.us-east-1.amazonaws.com/dev/inmueble/${aptoId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(aptoDataWithInfoUpdated),
        }
      );

      const result = await response.json();

      switch (result?.message) {
        case "Inmueble actualizado correctamente":
          alert("Inmueble actualizado correctamente.");
          break;

        default:
          break;
      }
    } catch (err) {
      throw err;
    }
  };

  const getAptoData = async () => {
    try {
      const response = await fetch(
        `https://6jxatfx9w4.execute-api.us-east-1.amazonaws.com/dev/inmueble/${aptoId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Error en la solicitud");
      }

      const result = await response.json();

      const defaultForm = inventoryItems.map((item) => {
        const match = result.elementos.find(
          (res: { nombre: string }) => res.nombre === item
        );

        return {
          nombre: item,
          instalado: match?.instalado ?? null,
          observaciones: match?.observaciones ?? "",
          revisado: match?.revisado ?? null,
          link_imagen: match?.link_imagen ?? null,
        };
      });

      localStorage.setItem("apto_more_data", JSON.stringify(result));
      setComplementData(result);
      localStorage.setItem("apto", JSON.stringify(defaultForm));
      setFormData(defaultForm);
    } catch (err) {
      throw err;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setIsLoggedIn(false);
  };

  const handleLoadImageAndGetUrl = async (name: string, index: number) => {
    const file = pendingImages[index];

    if (!file) return;

    try {
      const base64Image = await fileToBase64(file);

      console.log(base64Image);

      const body = {
        inmuebleId: aptoId,
        elemento: name.split(" ").join("_"),
        fileType: "jpg",
        base64File: base64Image.split(",")[1],
      };

      const response = await fetch(
        `https://6jxatfx9w4.execute-api.us-east-1.amazonaws.com/dev/upload-file`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const result = await response.json();

      switch (result?.message) {
        case "Archivo subido":
          const updatedData = [...formData];

          updatedData[index] = {
            ...updatedData[index],
            link_imagen: result?.url,
          };

          setFormData(updatedData);

          const newPending = [...pendingImages];

          newPending[index] = null;

          setPendingImages(newPending);
          break;

        default:
          break;
      }
    } catch (err) {
      console.error(err);
    }
  };

  const closePreview = () => {
    setPreviewImageUrl(null);
  };

  return (
    <>
      <div className={`bg-gray-100 ${roboto.className}`}>
        {!isLoggedIn ? (
          <div className="min-h-screen p-4 flex items-center justify-center w-full flex justify-center">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6">
              <form
                onSubmit={handleLogin}
                className="flex flex-col gap-4 items-center"
              >
                <Image
                  src="https://pagina-otacc.s3.amazonaws.com/pages/otacc-page/assets/icons/logo-otacc.webp"
                  alt="Logo"
                  width={250}
                  height={200}
                  className="mb-4"
                />
                <input
                  type="text"
                  placeholder="Usuario"
                  className="w-full border rounded-lg px-4 py-2"
                  value={login.username}
                  onChange={(e) =>
                    setLogin({ ...login, username: e.target.value })
                  }
                  required
                />
                <input
                  type="password"
                  placeholder="Contraseña"
                  className="w-full border rounded-lg px-4 py-2"
                  value={login.password}
                  onChange={(e) =>
                    setLogin({ ...login, password: e.target.value })
                  }
                  required
                />
                <button
                  type="submit"
                  className="w-full bg-[#3B3E43] text-white rounded-lg px-4 py-2 hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                  disabled={disableLoginButton}
                  title="login"
                >
                  {disableLoginButton ? "Cargando..." : "Iniciar sesión"}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col justify-center items-center">
            <nav className="w-full bg-white flex justify-between items-center px-6 py-4">
              <Image
                src="https://pagina-otacc.s3.amazonaws.com/pages/otacc-page/assets/icons/logo-otacc.webp"
                alt="Logo"
                width={150}
                height={75}
              />

              <div>
                <button
                  className="bg-red-500 text-white hover:bg-red-600 transition cursor-pointer border rounded-lg px-4 py-2"
                  title="logout"
                  onClick={handleLogout}
                >
                  Salir
                </button>
              </div>
            </nav>
            <section className="w-[90vw] lg:w-[1004px] grid grid-cols-1 lg:grid-cols-2 gap-4 py-6">
              <div className="flex flex-col gap-4">
                <h1 className="text-lg font-semibold">
                  Ficha técnica del inmueble
                </h1>
                <p>Nombre del propietario: {complementData?.propietario}</p>
                <p>
                  Número del apartamento: {complementData?.numeroApartamento}
                </p>
                <p>Fecha de entrega: {complementData?.fechaEntrega}</p>
              </div>
              <div className="flex flex-col gap-4">
                <h1 className="text-lg font-semibold">
                  Descripción general del apartamento
                </h1>
                <p>
                  Estado general de limpieza: {complementData?.estadoLimpieza}
                </p>
                <p>
                  Observaciones sobre daños, efectos o anomalias existentes:{" "}
                  {complementData?.observaciones}
                </p>
              </div>
            </section>
            <div className="w-[90vw] lg:w-[1004px] h-[1px] bg-gray-200"></div>
            <section className="w-[90vw] lg:w-[1004px] flex flex-col justify-between lg:flex-row gap-4 p-4">
              <form onSubmit={handleSubmit} className="space-y-6">
                <h2 className="w-full text-xl font-semibold text-center">
                  Inventario y estado de elementos
                </h2>
                <div className="hidden w-full border-b pb-6 space-y-2 lg:grid grid-cols-5 gap-4">
                  <p>Elemento</p>
                  <p>Instalado</p>
                  <p>Observaciones</p>
                  <p>Revisado</p>
                  <p>Imagen</p>
                </div>
                {formData &&
                  Array.isArray(formData) &&
                  formData.map((item, index) => (
                    <div
                      key={index}
                      className="w-full border-b pb-6 space-y-2 grid grid-cols-1 lg:grid-cols-5 gap-4 items-center"
                    >
                      <div>
                        <p className="font-semibold lg:hidden ">Elemento:</p>
                        <p className="font-medium">{item.nombre}</p>
                      </div>

                      <div className="flex gap-4">
                        <p className="font-semibold lg:hidden">Instalado:</p>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name={`installed-${index}`}
                            checked={item.instalado === true}
                            onChange={() =>
                              handleInputChange(index, "instalado", true)
                            }
                            className="mr-2"
                          />
                          Sí
                        </label>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name={`installed-${index}`}
                            checked={item.instalado === false}
                            onChange={() =>
                              handleInputChange(index, "instalado", false)
                            }
                            className="mr-2"
                          />
                          No
                        </label>
                      </div>
                      <div>
                        <p className="font-semibold lg:hidden">
                          Observaciones:
                        </p>
                        <input
                          type="text"
                          placeholder="Estado / Observaciones"
                          className="w-full border rounded px-3 py-2"
                          value={item.observaciones}
                          onChange={(e) =>
                            handleInputChange(
                              index,
                              "observaciones",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="flex gap-4 pt-2">
                        <p className="semibold lg:hidden">Revisado:</p>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name={`reviewed-${index}`}
                            checked={item.revisado === true}
                            onChange={() =>
                              handleInputChange(index, "revisado", true)
                            }
                            className="mr-2"
                          />
                          Sí
                        </label>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name={`reviewed-${index}`}
                            checked={item.revisado === false}
                            onChange={() =>
                              handleInputChange(index, "revisado", false)
                            }
                            className="mr-2"
                          />
                          No
                        </label>
                      </div>

                      <div className="flex flex-col gap-2">
                        <p className="font-semibold lg:hidden">Imagen:</p>
                        {item.link_imagen && (
                          <div className="pt-2">
                            {typeof item.link_imagen === "string" ? (
                              <Image
                                src={`${
                                  item.link_imagen
                                }?t=${new Date().getTime()}`}
                                alt="Adjunto"
                                width={100}
                                height={100}
                                className="max-w-xs rounded cursor-pointer"
                                onClick={() =>
                                  setPreviewImageUrl(item.link_imagen!)
                                }
                              />
                            ) : (
                              <p className="text-sm text-gray-600">
                                Imagen lista para enviar
                              </p>
                            )}
                          </div>
                        )}

                        <div className="flex flex-col gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageUpload(index, e)}
                            className="w-full border rounded bg-gray-100 cursor-pointer"
                          />

                          {pendingImages[index] && (
                            <button
                              onClick={() =>
                                handleLoadImageAndGetUrl(item.nombre, index)
                              }
                              title="Cargar imagen"
                              className="w-full bg-[#3B3E43] text-white rounded-lg hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                            >
                              Cargar imagen
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                <button
                  type="submit"
                  className="w-full bg-[#3B3E43] text-white rounded-lg px-4 py-2 hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                  title="Enviar"
                >
                  Enviar
                </button>
              </form>
            </section>
          </div>
        )}
        {previewImageUrl && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="relative w-[90vw] lg:w-1/4">
              <button
                onClick={closePreview}
                className="absolute top-2 right-2 bg-white rounded-full px-2 py-1 text-black hover:bg-gray-200 cursor-pointer"
              >
                ✕
              </button>
              <Image
                src={`${previewImageUrl}?t=${new Date().getTime()}`}
                alt="Vista previa"
                width={600}
                height={600}
                className="rounded shadow-lg max-h-[90vh] w-auto h-auto"
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
