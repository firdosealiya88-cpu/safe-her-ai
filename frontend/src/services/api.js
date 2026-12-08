
import axios from "axios";

const API = axios.create({
    baseURL: "http://localhost:5000/api"
});

API.interceptors.request.use((config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
        config.headers.delete?.("Content-Type");
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
    }

    return config;
});

export default API;
