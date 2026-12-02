export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <h2>An experiment, with the receipts attached</h2>
          <p>
            This is a research forecast, not a warning system. It is scored in public against what beach volunteers
            actually reported, and the results page shows where it falls short.
          </p>
          <p>
            Code (MIT): <a href="https://github.com/nareshrajesh787/sargassum-forecast">github.com/nareshrajesh787/sargassum-forecast</a>.
            Contact: <a href="mailto:nareshrajesh787@gmail.com">nareshrajesh787@gmail.com</a>
          </p>
        </div>
        <div className="credits">
          <p>
            Beach observations: FIU Sargassum Watch (Marine Macroalgae Research Lab). Satellite AFAI: NOAA AOML Atlantic
            OceanWatch and USF Optical Oceanography Lab. Currents: E.U. Copernicus Marine Service Information. Winds and
            waves: Open-Meteo.com (Météo-France, NOAA GFS). Tides: NOAA CO-OPS. Coastlines: Natural Earth (public domain).
          </p>
        </div>
      </div>
    </footer>
  );
}
