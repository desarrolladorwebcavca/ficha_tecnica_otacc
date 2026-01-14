"use client";

import {
  useState,
  ChangeEvent,
  FormEvent,
  useEffect,
} from "react";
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
  link_formato: string;
  link_imagen: string[];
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

  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [disableLoginButton, setDisableLoginButton] = useState(false);
  const [formData, setFormData] = useState<FormDataItem[]>([]);
  const [complementData, setComplementData] = useState<ComplementData>({});
  const [aptoId, setAptoId] = useState("");
  const [pendingImages, setPendingImages] = useState<(File[] | null)[]>([]);
  const [carouselImages, setCarouselImages] = useState<string[]>([]);
  const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);
  const [excelPending, setExcelPending] = useState<File | null>(null);
  const [excelUrl, setExcelUrl] = useState("");
  const [carouselFormIndex, setCarouselFormIndex] = useState<number | null>(
    null
  );
  const [role, setRole] = useState<
    | "admin"
    | "visor"
    | "interventor"
    | "residente"
    | "auxiliar"
    | "contratista"
    | null
  >(null);

  useEffect(() => {
    if (id) {
      sessionStorage.setItem("id_apto", id);
      setAptoId(id);
    }
  }, [id]);

  useEffect(() => {
    getAptoData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aptoId, isLoggedIn]);

  useEffect(() => {
    const storedUser = sessionStorage.getItem("user");

    if (storedUser) {
      setRole(JSON.parse(storedUser).rol);
      setIsLoggedIn(true);
    }
  }, [isLoggedIn]);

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
            sessionStorage.setItem("user", JSON.stringify(result?.user));
            setDisableLoginButton(false);
            setLogin({ username: "", password: "" });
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

  const handleShowLoginScreen = () => {
    setIsLoggedIn(false);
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
    const files = e.target.files ? Array.from(e.target.files) : null;

    const newPendingImages = [...pendingImages];
    newPendingImages[index] = files;
    setPendingImages(newPendingImages);
  };

  const handleExcelUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files ? e.target.files[0] : null;
    setExcelPending(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      const formDataMapped = formData.map((item) => ({
        ...item,
        link_imagen: item.link_imagen.reduce(
          (accumulator: { [key: string]: string }, url, index) => {
            accumulator[index + 1] = url;
            return accumulator;
          },
          {} as { [key: string]: string }
        ),
      }));

      const aptoDataWithInfoUpdated = {
        ...complementData,
        link_formato: excelUrl,
        elementos: formDataMapped,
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
          link_formato: match?.link_formato ?? "",
          link_imagen: match?.link_imagen
            ? Array.isArray(match.link_imagen)
              ? match.link_imagen
              : Object.values(match.link_imagen)
            : [],
        };
      });

      sessionStorage.setItem("apto_more_data", JSON.stringify(result));
      setComplementData(result);
      sessionStorage.setItem("apto", JSON.stringify(defaultForm));
      setFormData(defaultForm);
    } catch (err) {
      throw err;
    }
  };

  const handleLogout = () => {
    const keyToKeep = "id_apto";

    Object.keys(sessionStorage).forEach((key) => {
      if (key !== keyToKeep) {
        sessionStorage.removeItem(key);
      }
    });

    setIsLoggedIn(true);
    window.location.reload();
  };

  const handleLoadImageAndGetUrl = async (name: string, index: number) => {
    const files = pendingImages[index];

    if (!files || files?.length === 0) return;

    const uploadedUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      try {
        const base64Image = await fileToBase64(file);

        const body = {
          inmuebleId: aptoId,
          elemento: `${file.name}_${name.split(" ").join("_")}`,
          fileType: "jpg",
          base64File: base64Image.split(",")[1],
          consecutivo: i,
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
            uploadedUrls.push(result.url);
            break;

          default:
            break;
        }
      } catch (err) {
        console.error(err);
      }
    }

    const updatedData = [...formData];

    updatedData[index].link_imagen = [
      ...(updatedData[index].link_imagen || []),
      ...uploadedUrls,
    ];
    setFormData(updatedData);

    const newPending = [...pendingImages];
    newPending[index] = null;
    setPendingImages(newPending);
  };

  const handleFileUpload = async () => {
    if (!excelPending) return;

    try {
      const base64File = await fileToBase64(excelPending);

      const body = {
        inmuebleId: aptoId,
        fileType: "xlsx",
        elemento: "ficha_tecnica",
        base64File: base64File.split(",")[1],
        consecutivo: 0,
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
          setExcelUrl(result.url);
          break;

        default:
          break;
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFormChange = (e: FormEvent<HTMLFormElement>) => {
    const target = e.target as HTMLInputElement;
    const { name, value } = target;

    setComplementData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDeleteImage = () => {
    const updatedImages = [...carouselImages];
    updatedImages.splice(currentCarouselIndex, 1);
    setCarouselImages(updatedImages);

    if (carouselFormIndex !== null) {
      const updatedFormData = [...formData];
      const currentItem = updatedFormData[carouselFormIndex];

      const updatedItemImages = [...(currentItem.link_imagen || [])];
      updatedItemImages.splice(currentCarouselIndex, 1);

      updatedFormData[carouselFormIndex] = {
        ...currentItem,
        link_imagen: updatedItemImages,
      };

      setFormData(updatedFormData);
    }

    setCurrentCarouselIndex((prev) =>
      prev >= updatedImages.length
        ? Math.max(0, updatedImages.length - 1)
        : prev
    );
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
                {role && (
                  <button
                    className="bg-red-500 text-white hover:bg-red-600 transition cursor-pointer border rounded-lg px-4 py-2"
                    title="logout"
                    onClick={handleLogout}
                  >
                    Salir
                  </button>
                )}
                {!role && (
                  <button
                    className="bg-[#3B3E43] text-white hover:bg-white hover:text-[#3B3E43] transition cursor-pointer border rounded-lg px-4 py-2"
                    title="login"
                    onClick={handleShowLoginScreen}
                  >
                    Iniciar sesión
                  </button>
                )}
              </div>
            </nav>
            <section className="w-[90vw] lg:w-[1004px] py-6">
              <form
                onChange={handleFormChange}
                className="grid grid-cols-1 lg:grid-cols-2 gap-4"
              >
                <div className="flex flex-col gap-4">
                  <h1 className="text-lg font-semibold">
                    Ficha técnica del inmueble
                  </h1>
                  <p>
                    Nombre del propietario:{" "}
                    <input
                      className="w-full border rounded px-3 py-2"
                      type="text"
                      value={complementData?.propietario}
                      name="propietario"
                      disabled={!role}
                    />
                  </p>
                  <p className="flex flex-col">
                    Número del apartamento:
                    <span>{complementData?.numeroApartamento}</span>
                  </p>
                  <p>
                    Fecha de entrega:
                    <input
                      type="date"
                      name="fechaEntrega"
                      className="w-full border rounded px-3 py-2"
                      value={complementData?.fechaEntrega}
                      disabled={!role}
                    />
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  <h1 className="text-lg font-semibold">
                    Descripción general del apartamento
                  </h1>
                  <p>
                    Estado general de limpieza:
                    <input
                      type="text"
                      name="estadoLimpieza"
                      className="w-full border rounded px-3 py-2"
                      value={complementData?.estadoLimpieza}
                      disabled={!role}
                    />
                  </p>
                  <p>
                    Observaciones sobre daños, efectos o anomalias existentes:{" "}
                    <input
                      type="text"
                      name="observaciones"
                      className="w-full border rounded px-3 py-2"
                      value={complementData?.observaciones}
                      disabled={!role}
                    />
                  </p>
                </div>
              </form>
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
                            disabled={
                              role === "admin" ||
                              role === "residente" ||
                              role === "auxiliar"
                                ? false
                                : true
                            }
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
                            disabled={
                              role === "admin" ||
                              role === "residente" ||
                              role === "auxiliar"
                                ? false
                                : true
                            }
                          />
                          No
                        </label>
                      </div>
                      <div>
                        <p className="font-semibold lg:hidden">
                          Observaciones:
                        </p>
                        <textarea
                          className="w-full border rounded px-3 py-2 resize-none"
                          value={item.observaciones}
                          rows={5}
                          onChange={(e) =>
                            handleInputChange(
                              index,
                              "observaciones",
                              e.target.value
                            )
                          }
                          placeholder="Observaciones"
                          disabled={
                            role === "admin" ||
                            role === "residente" ||
                            role === "auxiliar"||
                            role === "interventor"
                              ? false
                              : true
                          }
                        ></textarea>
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
                            disabled={role === "interventor" ? false : true}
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
                            disabled={role === "interventor" ? false : true}
                          />
                          No
                        </label>
                      </div>

                      <div className="flex flex-col gap-2">
                        <p className="font-semibold lg:hidden">Imagen:</p>
                        {item.link_imagen && item.link_imagen.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-2">
                            {item.link_imagen
                              .slice(0, 5)
                              .map((imgUrl, imgIndex) => (
                                <Image
                                  key={imgIndex}
                                  src={`${imgUrl}?t=${new Date().getTime()}`}
                                  alt={`Adjunto ${imgIndex + 1}`}
                                  width={50}
                                  height={50}
                                  className="rounded cursor-pointer border hover:opacity-80 transition"
                                  onClick={() => {
                                    setCarouselImages(item.link_imagen);
                                    setCarouselFormIndex(index);
                                    setCurrentCarouselIndex(0);
                                  }}
                                  unoptimized
                                />
                              ))}
                          </div>
                        )}
                        {(role === "admin" ||
                          role === "residente" ||
                          role === "auxiliar") && (
                          <div className="flex flex-col gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              multiple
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
                        )}
                      </div>
                    </div>
                  ))}
                <div className="grid grid-cols-2 gap-4 items-end">
                  {(role === "admin" ||
                    role === "interventor" ||
                    role === "auxiliar" ||
                    role === "residente") && (
                    <label className="cursor-pointer w-full flex flex-col gap-2">
                      <p className="font-semibold">Adjuntar excel:</p>
                      <input
                        type="file"
                        name="excel"
                        accept=".xlsx, .xls"
                        onChange={handleExcelUpload}
                        className="w-full border rounded bg-gray-100 cursor-pointer"
                      />
                      {excelPending && (
                        <button
                          className="w-full h-[50%] bg-[#3B3E43] text-white rounded-lg px-4 hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                          onClick={handleFileUpload}
                          title="Cargar excel"
                        >
                          Cargar excel
                        </button>
                      )}
                    </label>
                  )}
                  {complementData.link_formato && (
                    <a
                      href={complementData.link_formato}
                      className="w-full h-[50%] flex justify-center items-center bg-[#3B3E43] text-white rounded-lg px-4 py-2 hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                      title="Descargar excel"
                    >
                      Descargar excel
                    </a>
                  )}
                </div>
                <div className="flex gap-4 items-end">
                  {(role === "admin" ||
                    role === "interventor" ||
                    role === "residente" ||
                    role === "auxiliar") && (
                    <button
                      type="submit"
                      className="w-full h-[50%] bg-[#3B3E43] text-white rounded-lg px-4 py-2 hover:bg-white hover:text-[#3B3E43] border border-[#3B3E43] transition cursor-pointer"
                      title="Enviar"
                    >
                      Enviar
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>
        )}
        {carouselImages.length > 0 && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
            <div className="relative w-[90vw] max-w-3xl flex flex-col items-center">
              <button
                onClick={() => setCarouselImages([])}
                className="absolute top-6 right-6 bg-white rounded-full px-2 py-1 text-black hover:bg-gray-200 cursor-pointer"
              >
                ✕
              </button>

              <div className="mt-4 w-max-[700px] flex flex-col gap-4 justify-between items-center w-full px-4">
                <Image
                  src={`${
                    carouselImages[currentCarouselIndex]
                  }?t=${new Date().getTime()}`}
                  alt={`Imagen ${currentCarouselIndex + 1}`}
                  width={700}
                  height={500}
                  className="object-contain rounded shadow-xl w-full h-[20rem] lg:h-[45rem]"
                  unoptimized
                />

                {role && (
                  <button
                    onClick={handleDeleteImage}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
                  >
                    Eliminar imagen
                  </button>
                )}

                <div className="w-full flex gap-4 justify-between items-center">
                  <button
                    onClick={() =>
                      setCurrentCarouselIndex((prev) =>
                        prev === 0 ? carouselImages.length - 1 : prev - 1
                      )
                    }
                    className="text-white bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded cursor-pointer"
                  >
                    ⟨ Anterior
                  </button>

                  <span className="text-white text-sm">
                    {currentCarouselIndex + 1} / {carouselImages.length}
                  </span>

                  <button
                    onClick={() =>
                      setCurrentCarouselIndex((prev) =>
                        prev === carouselImages.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="text-white bg-gray-700 hover:bg-gray-600 px-4 py-2 rounded cursor-pointer"
                  >
                    Siguiente ⟩
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
