import { createContext, useContext, useState } from "react";

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
    const [pincode, setPincode] = useState(
        () => localStorage.getItem("deliveryPincode") || ""
    );

    const selectPincode = (value) => {
        const normalizedPincode = value.trim();

        if(!/^[1-9]\d{5}$/.test(normalizedPincode)) {
            return false;
        }

        localStorage.setItem("deliveryPincode", normalizedPincode);
        setPincode(normalizedPincode);
        return true;
    };

    return (
        <LocationContext.Provider value={{ pincode, selectPincode }}>
            {children}
        </LocationContext.Provider>
    );
}

export function useLocation() {
    return useContext(LocationContext);
}