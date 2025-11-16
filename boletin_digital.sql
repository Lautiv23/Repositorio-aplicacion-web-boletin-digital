-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 04-11-2025 a las 14:42:01
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `boletin_digital`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `materias`
--

CREATE TABLE `materias` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `materias`
--

INSERT INTO `materias` (`id`, `nombre`, `descripcion`) VALUES
(1, 'Matemáticas', 'Estudio de números, formas, estructuras y cambios.'),
(2, 'Historia', 'Estudio del pasado y desarrollo de las sociedades humanas.'),
(3, 'Literatura', 'Análisis y crítica de obras literarias.'),
(4, 'Física', 'Estudio de la materia, energía y fenómenos naturales.'),
(5, 'Química', 'Estudio de la composición, estructura y propiedades de la materia.');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `notas`
--

CREATE TABLE `notas` (
  `id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `materia_id` int(11) NOT NULL,
  `cuatrimestre` enum('q1','q2') NOT NULL,
  `nota_parcial_1` decimal(4,2) DEFAULT NULL,
  `nota_parcial_2` decimal(4,2) DEFAULT NULL,
  `nota_cuatrimestre` decimal(4,2) DEFAULT NULL,
  `fecha_ultima_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `notas`
--

INSERT INTO `notas` (`id`, `estudiante_id`, `materia_id`, `cuatrimestre`, `nota_parcial_1`, `nota_parcial_2`, `nota_cuatrimestre`, `fecha_ultima_actualizacion`) VALUES
(4, 6, 1, 'q1', 6.00, 6.50, 6.25, '2025-10-17 14:21:48'),
(5, 6, 2, 'q1', 5.00, 6.00, 5.50, '2025-10-17 14:21:48'),
(6, 6, 3, 'q1', 7.00, 7.00, 7.00, '2025-10-17 14:21:48'),
(12, 18, 2, 'q1', 5.00, NULL, NULL, '2025-11-02 23:16:26'),
(14, 18, 1, 'q1', NULL, 10.00, NULL, '2025-11-03 01:18:55'),
(15, 18, 3, 'q1', 2.00, NULL, NULL, '2025-11-03 03:55:39'),
(16, 18, 5, 'q2', NULL, 10.00, NULL, '2025-11-03 07:36:53');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `dni` varchar(8) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `rol` enum('estudiante','alumnado','administrador') NOT NULL,
  `curso` varchar(50) DEFAULT NULL,
  `estado` enum('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'aprobado',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `dni`, `nombre`, `apellido`, `email`, `password`, `rol`, `curso`, `estado`, `fecha_creacion`) VALUES
(1, '00000001', 'Admin', 'Colegio', 'admin@colegio.com', 'admin_pass', 'administrador', 'Dirección', 'aprobado', '2025-10-17 14:21:48'),
(2, '11111111', 'Ana', 'Gómez', 'anagomez@colegio.com', 'pass123', 'alumnado', 'Alumnado', 'aprobado', '2025-10-17 14:21:48'),
(6, '44444444', 'Sofía', 'Martínez', 'sofia@estudiante.com', 'pass', 'estudiante', '4to B', 'aprobado', '2025-10-17 14:21:48'),
(18, '47588733', 'lautaro', 'villoldo', 'lautarovilloldo23@gmail.com', '1234', 'estudiante', '7mo 3ra', 'aprobado', '2025-11-02 22:25:31'),
(37, '47588722', 'prueba', 'lau', '47588733@gmail', '1', 'estudiante', '3', 'pendiente', '2025-11-03 10:16:59');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `materias`
--
ALTER TABLE `materias`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nombre` (`nombre`);

--
-- Indices de la tabla `notas`
--
ALTER TABLE `notas`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `estudiante_id_materia_id_cuatrimestre` (`estudiante_id`,`materia_id`,`cuatrimestre`),
  ADD KEY `materia_id` (`materia_id`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `dni` (`dni`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `materias`
--
ALTER TABLE `materias`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `notas`
--
ALTER TABLE `notas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `notas`
--
ALTER TABLE `notas`
  ADD CONSTRAINT `notas_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `notas_ibfk_2` FOREIGN KEY (`materia_id`) REFERENCES `materias` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
